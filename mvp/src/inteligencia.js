// Las tres piezas que «piensan»: clasificador de texto libre, buscador de la base de
// conocimiento y motor de reglas de escalado. Son deterministas y explicables: cada
// resultado dice por qué ha salido (palabras que coinciden, regla que se ha aplicado).
import { cfg, db, etiquetaEquipo, nombreServicio, nombreTipo } from './datos.js';
import { norm, palabras, raices, reFrase } from './texto.js';

let compilado = null;

/** Hay que llamarlo al arrancar y cada vez que se recarga la configuración. */
export function prepararInteligencia() {
  const patrones = lista => lista.map(x => ({
    id: x.id,
    pats: (x.palabras || []).map(p => ({ re: reFrase(p), peso: norm(p).includes(' ') ? 2 : 1, palabra: p })),
  }));
  compilado = {
    servicios: patrones(cfg.catalogo.servicios),
    tipos: patrones(cfg.catalogo.tipos),
    kb: cfg.kb.map(a => ({
      art: a,
      titulo: new Set(raices(a.titulo)),
      etiquetas: new Set(raices(a.etiquetas.join(' '))),
      resumen: new Set(raices(a.resumen)),
      pasos: new Set(raices(a.pasos.join(' ') + ' ' + (a.nota || ''))),
    })),
  };
}

// ---- Clasificador ---------------------------------------------------------------------

function mejor(lista, texto) {
  let top = null;
  for (const x of lista) {
    let puntos = 0;
    const vistas = [];
    for (const k of x.pats) {
      if (k.re.test(texto)) { puntos += k.peso; vistas.push(k.palabra); }
    }
    if (puntos > 0 && (!top || puntos > top.puntos)) top = { id: x.id, puntos, palabras: vistas };
  }
  return top;
}

/** Deduce servicio y tipo de incidencia de un texto libre (chat, WhatsApp, correo). */
export function clasificarTexto(texto) {
  const t = norm(texto);
  const s = mejor(compilado.servicios, t);
  const ti = mejor(compilado.tipos, t);
  return {
    servicio: s ? s.id : null,
    tipo: ti ? ti.id : null,
    pistas: { servicio: s ? s.palabras : [], tipo: ti ? ti.palabras : [] },
  };
}

// ---- Base de conocimiento ------------------------------------------------------------

/**
 * Busca artículos relevantes para un texto. Devuelve [{ id, titulo, resumen, audiencia, puntos, coincide }].
 * `audiencia: 'cliente'` limita a los artículos de autoayuda; el resto ve también los internos.
 */
export function buscarKb({ texto = '', servicio = null, tipo = null, audiencia = 'todas', max = 4, minimo = 3 } = {}) {
  const consulta = new Map(); // raíz → palabra original
  for (const p of palabras(texto)) if (!consulta.has(p.raiz)) consulta.set(p.raiz, p.original);
  const sinTexto = consulta.size === 0;
  const res = [];
  for (const a of compilado.kb) {
    if (audiencia === 'cliente' && a.art.audiencia !== 'cliente') continue;
    let puntos = 0;
    const coincide = [];
    for (const [r, original] of consulta) {
      let s = 0;
      if (a.titulo.has(r)) s += 3;
      if (a.etiquetas.has(r)) s += 3;
      if (a.resumen.has(r)) s += 1;
      if (a.pasos.has(r)) s += 0.5;
      if (s > 0) { puntos += Math.min(s, 4); coincide.push(original); }
    }
    const mismoServicio = servicio && a.art.servicios.includes(servicio);
    if (sinTexto) {
      if (!mismoServicio) continue;
      puntos = 3 + (tipo && a.art.tipos.includes(tipo) ? 1 : 0) + Math.min(a.art.usos || 0, 100) / 100;
    } else {
      if (!coincide.length) continue;
      if (mismoServicio) puntos += 2;
      else if (servicio) puntos -= 3; // un artículo de otro servicio tiene que coincidir mucho para proponerse
      if (tipo && a.art.tipos.includes(tipo)) puntos += 1;
    }
    if (puntos < minimo) continue;
    res.push({
      id: a.art.id, titulo: a.art.titulo, resumen: a.art.resumen, audiencia: a.art.audiencia, fuente: a.art.fuente || '',
      usos: a.art.usos || 0, puntos: Math.round(puntos * 10) / 10, coincide: coincide.slice(0, 5),
    });
  }
  res.sort((x, y) => y.puntos - x.puntos || y.usos - x.usos);
  return res.slice(0, max);
}

// ---- Motor de reglas -------------------------------------------------------------------

const CONDICIONES = [
  ['cliente', 'cliente', v => 'cliente = ' + (cfg.idx.cliente.get(v)?.nombre || v)],
  ['contrato', 'contrato', v => 'contrato = ' + (cfg.catalogo.contratos[v]?.nombre || v)],
  ['tipo', 'tipo', v => 'tipo de incidencia = ' + nombreTipo(v)],
  ['servicio', 'servicio', v => 'servicio = ' + nombreServicio(v)],
  ['prioridadCaso', 'prioridad', v => 'prioridad = ' + v],
  ['nivelOrigen', 'nivel', v => 'viene de nivel ' + v],
  ['equipoOrigen', 'equipo', v => 'viene de ' + (cfg.idx.equipo.get(v)?.nombre || v)],
];

/** Devuelve la lista de condiciones cumplidas (texto legible) o null si la regla no aplica. */
export function coincideRegla(regla, ctx) {
  const si = regla.si || {};
  const motivos = [];
  for (const [campo, clave, describir] of CONDICIONES) {
    const lista = si[campo];
    if (!Array.isArray(lista) || !lista.length) continue;
    if (!lista.includes(ctx[clave])) return null;
    motivos.push(describir(ctx[clave]));
  }
  // Pruebas realizadas: la regla aplica si ya se ha seguido alguno de estos artículos sin resolver el caso.
  if (Array.isArray(si.probado) && si.probado.length) {
    const hit = si.probado.find(id => (ctx.probados || []).includes(id));
    if (!hit) return null;
    motivos.push(`ya se aplicó ${hit} sin resolverlo`);
  }
  if (Array.isArray(si.palabras) && si.palabras.length) {
    const t = norm(ctx.texto);
    const hit = si.palabras.find(p => reFrase(p).test(t));
    if (!hit) return null;
    motivos.push(`el texto menciona «${hit}»`);
  }
  return motivos;
}

/**
 * Evalúa las reglas activas por prioridad y propone destino.
 * ctx: { nivel, equipo, servicio, tipo, cliente, contrato, prioridad, texto, probados }
 * Nunca propone el equipo actual ni bajar de nivel: eso queda al criterio del técnico.
 */
export function proponerDestino(ctx) {
  const actual = cfg.idx.equipo.get(ctx.equipo);
  const vistos = new Set();
  const propuestas = [];
  const reglas = db.reglas.filter(r => r.activa !== false).sort((a, b) => b.prioridad - a.prioridad);
  for (const r of reglas) {
    const motivos = coincideRegla(r, ctx);
    if (!motivos) continue;
    const destino = cfg.idx.equipo.get(r.entonces?.equipo);
    if (!destino || destino.id === ctx.equipo) continue;
    if (actual && destino.nivel < actual.nivel) continue;
    if (vistos.has(destino.id)) continue;
    vistos.add(destino.id);
    propuestas.push({
      reglaId: r.id, nombre: r.nombre, porque: r.porque || '', destino: destino.id,
      destinoEtiqueta: etiquetaEquipo(destino.id),
      motivos: motivos.length ? motivos : ['regla por defecto'],
    });
  }
  return { principal: propuestas[0] || null, alternativas: propuestas.slice(1, 4) };
}
