// Indicadores para dirección y aprendizaje de las reglas a partir de las correcciones humanas.
import { cfg, db, bus, guardar, etiquetaEquipo, nombreServicio } from './datos.js';
import { ErrorApi, flujoDe } from './dominio.js';

const min = (a, b) => (new Date(b).getTime() - new Date(a).getTime()) / 60000;
const media = lista => (lista.length ? lista.reduce((s, x) => s + x, 0) / lista.length : 0);
const pct = (n, total) => (total ? Math.round((n / total) * 100) : 0);

function escalados() {
  const out = [];
  for (const t of db.tickets) {
    for (const e of t.eventos) if (e.tipo === 'escalado') out.push({ t, e });
  }
  return out;
}

/** Correcciones repetidas (mismo cliente y servicio, mismo destino elegido) que aún no cubre ninguna regla. */
function patrones(correcciones) {
  const grupos = new Map();
  for (const c of correcciones) {
    const k = [c.clienteId, c.servicio, c.elegido].join('|');
    if (!grupos.has(k)) grupos.set(k, { clienteId: c.clienteId, servicio: c.servicio, propuesto: c.propuesto, elegido: c.elegido, veces: 0, casos: [], motivo: c.motivo });
    const g = grupos.get(k);
    g.veces++;
    g.casos.push(c.ticketId);
  }
  return [...grupos.values()]
    .filter(g => g.veces >= 2)
    .filter(g => !db.reglas.some(r => r.activa !== false && r.si?.cliente?.includes(g.clienteId) && r.si?.servicio?.includes(g.servicio) && r.entonces?.equipo === g.elegido))
    .map(g => ({
      ...g,
      cliente: cfg.idx.cliente.get(g.clienteId)?.nombre || g.clienteId,
      servicioNombre: nombreServicio(g.servicio),
      propuestoEtiqueta: etiquetaEquipo(g.propuesto),
      elegidoEtiqueta: etiquetaEquipo(g.elegido),
    }))
    .sort((a, b) => b.veces - a.veces);
}

export function panel() {
  const ts = db.tickets;
  const resueltos = ts.filter(t => t.resueltoEn);
  const abiertos = ts.filter(t => !['resuelto', 'cerrado'].includes(t.estado));

  const flujos = {};
  for (const f of ['A', 'B', 'C', 'D']) flujos[f] = { casos: 0, minutos: [] };
  for (const t of resueltos) {
    const f = flujos[flujoDe(t)];
    f.casos++;
    f.minutos.push(min(t.creado, t.resueltoEn));
  }
  for (const f of Object.values(flujos)) {
    f.minMedio = Math.round(media(f.minutos));
    f.pct = pct(f.casos, resueltos.length);
    delete f.minutos;
  }

  const esc = escalados();
  const subidas = esc.filter(x => !x.e.datos?.devolucion); // las devoluciones al CAU se cuentan aparte
  const conRegla = subidas.filter(x => x.e.datos?.regla);
  const corregidos = conRegla.filter(x => x.e.datos.corregida);
  const correcciones = corregidos.map(({ t, e }) => ({
    ticketId: t.id, cuando: e.cuando, tecnico: e.actor.nombre, clienteId: t.clienteId,
    cliente: cfg.idx.cliente.get(t.clienteId)?.nombre || '', servicio: e.datos.clasificacion?.servicio || t.servicio,
    servicioNombre: nombreServicio(e.datos.clasificacion?.servicio || t.servicio),
    reglaId: e.datos.regla.id, propuesto: e.datos.regla.destino, propuestoEtiqueta: etiquetaEquipo(e.datos.regla.destino),
    elegido: e.datos.a.equipo, elegidoEtiqueta: etiquetaEquipo(e.datos.a.equipo), motivo: e.datos.motivoCorreccion,
  })).sort((a, b) => b.cuando.localeCompare(a.cuando));

  const carga = cfg.org.equipos.map(e => {
    const suyos = abiertos.filter(t => t.equipo === e.id);
    return { id: e.id, nombre: e.nombre, nivel: e.nivel, departamento: cfg.idx.depto.get(e.departamento).nombre, abiertos: suyos.length, enCola: suyos.filter(t => !t.tecnico).length };
  });

  const canales = cfg.catalogo.canales.map(c => ({ id: c.id, nombre: c.nombre, casos: ts.filter(t => t.canal === c.id).length }));
  const valoraciones = ts.filter(t => t.valoracion).map(t => t.valoracion.puntuacion);
  const respuestas = ts.filter(t => t.sla.primeraRespuesta).map(t => min(t.creado, t.sla.primeraRespuesta));
  const enPlazo = resueltos.filter(t => t.resueltoEn <= t.sla.resolucionAntes).length;

  const articulos = new Map();
  for (const a of db.autoservicio) articulos.set(a.articuloId, (articulos.get(a.articuloId) || 0) + 1);

  return {
    generado: new Date().toISOString(),
    totales: {
      casos: ts.length, abiertos: abiertos.length, resueltos: resueltos.length,
      enN1: abiertos.filter(t => t.nivel === 1).length, enN2: abiertos.filter(t => t.nivel === 2).length, enN3: abiertos.filter(t => t.nivel === 3).length,
    },
    indicadores: {
      resueltoEnCau: flujos.A.pct,
      minResolucion: Math.round(media(resueltos.map(t => min(t.creado, t.resueltoEn)))),
      minPrimeraRespuesta: Math.round(media(respuestas)),
      slaCumplido: pct(enPlazo, resueltos.length),
      satisfaccion: Math.round(media(valoraciones) * 10) / 10,
      valoraciones: valoraciones.length,
      autoservicio: db.autoservicio.length,
    },
    flujos,
    escalado: {
      total: subidas.length,
      conPropuesta: conRegla.length,
      aceptadas: conRegla.length - corregidos.length,
      corregidas: corregidos.length,
      acierto: pct(conRegla.length - corregidos.length, conRegla.length),
      conKbRevisada: pct(subidas.filter(x => (x.e.datos?.kb || []).length > 0).length, subidas.length),
      devueltos: esc.length - subidas.length,
    },
    carga, canales,
    correcciones: correcciones.slice(0, 12),
    patrones: patrones(correcciones),
    autoservicio: [...articulos].map(([id, casos]) => ({ id, titulo: cfg.idx.kb.get(id)?.titulo || id, casos })).sort((a, b) => b.casos - a.casos).slice(0, 5),
  };
}

// ---- Reglas ------------------------------------------------------------------------------

export function reglasConUso() {
  const uso = new Map();
  for (const { e } of escalados()) {
    const r = e.datos?.regla;
    if (!r) continue;
    const u = uso.get(r.id) || { propuestas: 0, aceptadas: 0 };
    u.propuestas++;
    if (!e.datos.corregida) u.aceptadas++;
    uso.set(r.id, u);
  }
  return [...db.reglas]
    .sort((a, b) => b.prioridad - a.prioridad)
    .map(r => ({ ...r, destinoEtiqueta: etiquetaEquipo(r.entonces.equipo), uso: uso.get(r.id) || { propuestas: 0, aceptadas: 0 } }));
}

const LISTAS = { cliente: 'cliente', contrato: null, tipo: 'tipo', servicio: 'servicio', nivelOrigen: null, equipoOrigen: 'equipo', prioridadCaso: null };

function limpiarCondiciones(si = {}) {
  const out = {};
  for (const [campo, indice] of Object.entries(LISTAS)) {
    let lista = si[campo];
    if (!Array.isArray(lista)) continue;
    lista = lista.filter(v => (indice ? cfg.idx[indice].has(v) : v !== '' && v != null));
    if (campo === 'nivelOrigen') lista = lista.map(Number).filter(n => [1, 2, 3].includes(n));
    if (lista.length) out[campo] = lista;
  }
  if (Array.isArray(si.palabras)) {
    const palabras = si.palabras.map(p => String(p).trim()).filter(Boolean).slice(0, 20);
    if (palabras.length) out.palabras = palabras;
  }
  if (Array.isArray(si.probado)) {
    const probado = si.probado.filter(id => cfg.idx.kb.has(id));
    if (probado.length) out.probado = probado;
  }
  return out;
}

export function crearRegla(d = {}, autor = '') {
  const destino = cfg.idx.equipo.get(d.entonces?.equipo);
  if (!destino) throw new ErrorApi(400, 'Elige el equipo de destino de la regla.');
  const si = limpiarCondiciones(d.si);
  if (!Object.keys(si).length) throw new ErrorApi(400, 'La regla necesita al menos una condición.');
  const nombre = String(d.nombre || '').trim();
  if (!nombre) throw new ErrorApi(400, 'Ponle un nombre a la regla.');
  const numeros = db.reglas.map(r => Number(String(r.id).replace(/\D/g, '')) || 0);
  const regla = {
    id: 'R-' + Math.max(100, ...numeros.map(n => n + 1)),
    prioridad: Math.max(1, Math.min(200, Math.round(Number(d.prioridad) || 105))),
    activa: true, nombre, si, entonces: { equipo: destino.id },
    porque: String(d.porque || '').trim(),
    origen: { tipo: d.aprendida ? 'aprendida' : 'manual', autor, cuando: new Date().toISOString() },
  };
  db.reglas.push(regla);
  guardar();
  bus.emit('reglas');
  return regla;
}

export function editarRegla(id, d = {}) {
  const r = db.reglas.find(x => x.id === id);
  if (!r) throw new ErrorApi(404, 'No existe esa regla.');
  if (typeof d.activa === 'boolean') r.activa = d.activa;
  if (d.prioridad !== undefined) r.prioridad = Math.max(1, Math.min(200, Math.round(Number(d.prioridad) || r.prioridad)));
  guardar();
  bus.emit('reglas');
  return r;
}
