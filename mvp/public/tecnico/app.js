// Consola del técnico. La usan el CAU (nivel 1) y todos los equipos especialistas: el mismo
// caso, con todo su historial, pasa de una cola a otra. Aquí se trabaja el caso, se consulta
// la base de conocimiento y se escala con la propuesta de las reglas y el motivo del salto.
import {
  h, $, icono, repintar, espera, api, subirEvidencia, conectarVivo, fijarIdentidad, cargarArranque, CFG,
  equipo, agente, clienteDe, contacto, servicio, tipo, etiquetaEquipo, depto, deptoDistinto, hora, cuando, hace, plazo, duracion, iniciales, pila,
  chipEstado, chipPrioridad, chipCanal, ICONO_CANAL, nombreCanal, canalEnFrase, aviso, avisoError, abrirModal, miniatura, abrirVisor, esImagen,
  cuerpoArticulo, articulo, estrellas,
} from '/comun/nucleo.js';
import { crearVideollamada } from '/comun/video.js';

const params = new URLSearchParams(location.search);
const INCRUSTADA = params.has('embed');
const app = $('#app');
if (INCRUSTADA) document.body.classList.add('incrustada');

const S = {
  agenteId: null,
  tickets: [],
  conectado: true,
  filtro: { cola: 'equipo', q: '', cerrados: false },
  selId: null,
  borrador: {},     // por caso: { modo: 'respuesta' | 'nota', texto, publico }
  prop: {},         // por caso: propuesta (artículos sugeridos y destino que marcan las reglas)
  reclasificando: null,
  bajar: false,
};

let vivo = null;
let video = null;

const yo = () => agente(S.agenteId);
const miEquipo = () => equipo(yo().equipo);
const sel = () => S.tickets.find(t => t.id === S.selId) || null;
const abierto = t => !['resuelto', 'cerrado'].includes(t.estado);
const esMio = t => t.equipo === yo().equipo;
const puedoActuar = t => abierto(t) && esMio(t);
const nombreAgente = id => agente(id)?.nombre || id;
const guardarLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const leerLocal = k => { try { return localStorage.getItem(k); } catch { return null; } };

// ---- Datos ----------------------------------------------------------------------------------------

function guardarTicket(t) {
  const i = S.tickets.findIndex(x => x.id === t.id);
  if (i >= 0) S.tickets[i] = t; else S.tickets.unshift(t);
}

async function cargar() {
  try { S.tickets = await api('/api/tickets'); } catch (e) { avisoError(e); }
  if (S.selId && !sel()) S.selId = null;
  if (S.selId) cargarPropuesta(S.selId);
  pintar();
}

async function cargarPropuesta(id) {
  const t = S.tickets.find(x => x.id === id);
  if (!t || !abierto(t)) { delete S.prop[id]; return; }
  try {
    S.prop[id] = await api(`/api/tickets/${id}/propuesta`);
    pintar();
  } catch { /* la tarjeta se queda como estaba */ }
}
const refrescarPropuesta = espera(id => cargarPropuesta(id), 250);

async function entrarComo(id) {
  if (!agente(id)) id = 'laura';
  S.agenteId = id;
  guardarLocal('ia-agente', id);
  fijarIdentidad({ rol: 'agente', id });
  S.filtro.cola = 'equipo';
  if (vivo) vivo.reconectar();
  else vivo = conectarVivo({ alRecibir, alConectar: cargar, alCambiarEstado: ok => { S.conectado = ok; pintar(); } });
}

function seleccionar(id) {
  S.selId = id;
  S.reclasificando = null;
  S.bajar = true;
  if (id) cargarPropuesta(id);
  if (!INCRUSTADA) history.replaceState(null, '', id ? '#' + id : location.pathname + location.search);
  pintar();
}

function alRecibir(m) {
  if (m.t === 'ticket') {
    const antes = S.tickets.find(x => x.id === m.ticket.id);
    guardarTicket(m.ticket);
    notificar(antes, m.ticket);
    if (m.ticket.id === S.selId) refrescarPropuesta(m.ticket.id);
    pintar();
  } else if (m.t === 'video') {
    video.recibir(m);
  } else if (m.t === 'reinicio') {
    S.selId = null;
    S.prop = {};
    cargar();
  }
}

function notificar(antes, t) {
  if (t.equipo !== yo().equipo || !abierto(t)) return;
  if (!antes) { aviso(`Nuevo caso en la cola: ${t.id} · ${t.asunto}`, { alPulsar: () => seleccionar(t.id) }); return; }
  if (antes.equipo !== t.equipo) { aviso(`Te han escalado ${t.id} · ${t.asunto}`, { alPulsar: () => seleccionar(t.id) }); return; }
  if (t.id === S.selId) return;
  const vistos = new Set(antes.eventos.map(e => e.id));
  const e = t.eventos.filter(x => !vistos.has(x.id) && x.actor && x.actor.rol === 'cliente').pop();
  if (e && (e.tipo === 'mensaje' || e.tipo === 'evidencia')) aviso(`${t.id} · ${e.actor.nombre}: ${e.tipo === 'mensaje' ? e.texto.slice(0, 80) : 'ha adjuntado un archivo'}`, { alPulsar: () => seleccionar(t.id) });
}

/** Ejecuta una acción sobre el caso seleccionado y muestra el resultado o el error. */
async function accion(ruta, cuerpo, textoOk) {
  try {
    const t = await api(ruta, { metodo: 'POST', cuerpo: cuerpo || {} });
    if (t && t.id) { guardarTicket(t); if (t.id === S.selId) cargarPropuesta(t.id); }
    if (textoOk) aviso(textoOk, { tipo: 'ok' });
    pintar();
    return t;
  } catch (e) {
    avisoError(e);
    return null;
  }
}

// ---- Barra superior --------------------------------------------------------------------------------

function barraSuperior() {
  const niveles = [1, 2, 3].map(n => h('optgroup', { label: 'Nivel ' + n }, CFG.agentes.filter(a => equipo(a.equipo).nivel === n).map(a =>
    h('option', { value: a.id }, `${a.nombre} · ${equipo(a.equipo).nombre}`))));
  const e = miEquipo();
  return h('header', { class: 'sup' },
    !INCRUSTADA && h('a', { class: 'logo', href: '/' }, h('span', { class: 'logo-marca' }, icono('logo', 15)), CFG.marca.nombre, h('small', {}, 'Consola técnica')),
    h('div', { class: 'persona', title: 'Cambia de técnico para ver la cola de cada equipo (demo)' },
      h('span', { class: 'avatar n' + e.nivel }, iniciales(yo().nombre)),
      h('select', { value: S.agenteId, 'aria-label': 'Técnico', dataset: { fk: 'persona' }, onchange: ev => { entrarComo(ev.target.value); S.selId = null; pintar(); } }, niveles),
      h('span', { class: 'chip n' + e.nivel }, 'Nivel ' + e.nivel)),
    h('span', { class: 'crece' }),
    e.id === 'cau' && h('button', { class: 'btn peq', type: 'button', onclick: registrarLlamada }, icono('telefono', 14), 'Registrar llamada'),
    !INCRUSTADA && [
      h('a', { class: 'enl', href: '/panel/' }, 'Panel'),
      h('a', { class: 'enl', href: '/ticketing/', target: '_blank', rel: 'noopener' }, 'Ticketing'),
      h('a', { class: 'enl', href: '/' }, 'Demo'),
    ],
    h('span', { class: 'conex' + (S.conectado ? '' : ' off'), title: S.conectado ? 'Conectado en tiempo real' : 'Reconectando…' }));
}

// ---- Cola ------------------------------------------------------------------------------------------

function ordenCola(a, b) {
  const aa = abierto(a), bb = abierto(b);
  if (aa !== bb) return aa ? -1 : 1;
  if (!aa) return b.actualizado.localeCompare(a.actualizado);
  if (a.prioridad !== b.prioridad) return a.prioridad.localeCompare(b.prioridad);
  return a.sla.resolucionAntes.localeCompare(b.sla.resolucionAntes);
}

function itemCola(t) {
  const p = abierto(t) ? plazo(t.sla.resolucionAntes) : null;
  const e = equipo(t.equipo);
  return h('button', { class: ['item', t.id === S.selId && 'sel', !abierto(t) && 'apagado'], type: 'button', onclick: () => seleccionar(t.id) },
    h('div', { class: 'fila' },
      h('span', { class: 'chip ' + t.prioridad }, t.prioridad), h('span', { class: 'mono tenue' }, t.id), h('span', { class: 'crece' }),
      p ? h('span', { class: 'sla ' + p.clase }, p.texto) : chipEstado(t.estado)),
    h('b', {}, t.asunto),
    h('small', {}, icono(ICONO_CANAL[t.canal], 12), h('span', { class: 'corta' }, clienteDe(t.clienteId).nombre)),
    h('div', { class: 'fila', style: 'margin-top:6px' },
      h('span', { class: 'chip n' + e.nivel }, 'N' + e.nivel + ' · ' + e.nombre),
      h('span', { class: 'crece' }),
      abierto(t) && (t.tecnico ? h('span', { class: 'avatar', style: 'width:22px;height:22px;font-size:10px', title: nombreAgente(t.tecnico) }, iniciales(nombreAgente(t.tecnico))) : h('span', { class: 'chip aviso' }, 'Sin asignar'))));
}

function columnaCola() {
  const f = S.filtro;
  const vivos = S.tickets.filter(abierto);
  const cuenta = { equipo: vivos.filter(esMio).length, mios: vivos.filter(t => t.tecnico === S.agenteId).length, todos: vivos.length };
  let lista = S.tickets.filter(t => f.cerrados || abierto(t));
  if (f.cola === 'equipo') lista = lista.filter(t => esMio(t) || (!abierto(t) && t.ruta.some(r => r.equipo === yo().equipo)));
  else if (f.cola === 'mios') lista = lista.filter(t => t.tecnico === S.agenteId || (!abierto(t) && t.resolucion && t.resolucion.por === S.agenteId));
  const q = f.q.trim().toLowerCase();
  if (q) lista = lista.filter(t => (t.id + ' ' + t.asunto + ' ' + clienteDe(t.clienteId).nombre).toLowerCase().includes(q));
  lista.sort(ordenCola);
  const pest = (id, texto) => h('button', { class: 'pestana' + (f.cola === id ? ' activa' : ''), type: 'button', onclick: () => { f.cola = id; pintar(); } }, `${texto} (${cuenta[id]})`);
  return h('aside', { class: 'cola' },
    h('div', { class: 'cola-cab' },
      h('div', { class: 'pestanas' }, pest('equipo', pila(miEquipo().nombre) === 'CAU' ? 'CAU' : 'Mi equipo'), pest('mios', 'Míos'), pest('todos', 'Todos')),
      h('div', { class: 'filtro' },
        h('input', { type: 'search', placeholder: 'Buscar caso o cliente', value: f.q, dataset: { fk: 'cola-q' }, oninput: e => { f.q = e.target.value; pintar(); } }),
        h('label', { class: 'fila', style: 'gap:5px;white-space:nowrap' }, h('input', { type: 'checkbox', checked: f.cerrados, onchange: e => { f.cerrados = e.target.checked; pintar(); } }), 'Resueltos'))),
    h('div', { class: 'cola-lista', dataset: { sk: 'cola' } },
      lista.length ? lista.map(itemCola) : h('div', { class: 'vacio' }, icono('check', 26), h('p', {}, 'No hay casos en esta cola.'))));
}

// ---- Historial del caso -----------------------------------------------------------------------------

const VEREDICTO = { aplicado: 'aplicado, sigue sin resolverse', no_aplica: 'no aplica' };
/** De dónde sale un artículo: la base de conocimiento de Integra está repartida en varios sitios. */
const chipFuente = k => k.fuente && h('span', { class: 'chip contorno', title: 'Dónde está publicado este artículo' }, icono('database', 11), k.fuente);
const quienEs = a => (a.rol === 'agente' ? `${a.nombre} · ${equipo(a.equipo)?.nombre || ''}` : a.nombre);

function hitoEscalado(e) {
  const d = e.datos;
  const a = equipo(d.a.equipo);
  const filas = [
    h('dt', {}, 'Quién'), h('dd', {}, `${quienEs(e.actor)} · ${cuando(e.cuando)}`),
    h('dt', {}, 'Por qué'), h('dd', {}, e.texto),
    h('dt', {}, 'Reglas'), h('dd', {}, d.regla
      ? (d.corregida
        ? [h('span', { class: 'chip aviso' }, 'Corregido por el técnico'), ` Las reglas proponían ${etiquetaEquipo(d.regla.destino)} (${d.regla.id}). «${d.motivoCorreccion}»`]
        : [h('span', { class: 'chip ok' }, 'Propuesta aceptada'), ` ${d.regla.id} · ${d.regla.nombre} (${d.regla.motivos.join(', ')})`])
      : d.devolucion ? 'Devolución: no pasa por las reglas ni cuenta como corrección.'
        : 'Sin propuesta de las reglas: destino elegido por el técnico.'),
    d.kb && d.kb.length > 0 && [h('dt', {}, 'KB revisada'), h('dd', {}, d.kb.map(k => `${k.articuloId} (${VEREDICTO[k.veredicto] || k.veredicto})`).join(' · '))],
  ];
  return h('div', { class: 'hito n' + a.nivel },
    h('div', { class: 't' }, icono('escalar', 17), `${etiquetaEquipo(d.de.equipo)}`, icono('flecha', 15), etiquetaEquipo(d.a.equipo),
      d.devolucion && h('span', { class: 'chip aviso' }, a.id === 'cau' ? 'Devuelto al CAU' : 'Devuelto')),
    h('dl', {}, filas),
    h('details', {}, h('summary', {}, 'Resumen de traspaso y mensaje al cliente'), h('pre', {}, d.resumen), h('pre', {}, 'Al cliente se le dijo: «' + d.mensajeCliente + '»')));
}

function eventoTecnico(e, t) {
  const linea = (...x) => h('div', { class: 'linea-ev' }, x);
  const d = e.datos || {};
  const deCliente = e.actor.rol === 'cliente';
  switch (e.tipo) {
    case 'creado':
      return [
        linea(`Caso abierto por ${canalEnFrase(d.canal)}`, d.enNombreDe ? ` por ${e.actor.nombre}, en nombre de ${d.enNombreDe}` : '', ` · ${cuando(e.cuando)}`, d.devolverLlamada ? ' · pide que le llamen' : ''),
        h('div', { class: 'ev' }, h('span', { class: 'avatar cliente' }, iniciales(contacto(t.contactoId).nombre)),
          h('div', { class: 'globo' }, h('div', { class: 'cabecilla' }, h('b', {}, contacto(t.contactoId).nombre), ' · lo que cuenta el cliente'), e.texto)),
      ];
    case 'mensaje':
      return h('div', { class: 'ev' + (deCliente ? '' : ' der') }, h('span', { class: 'avatar ' + (deCliente ? 'cliente' : 'n' + equipo(e.actor.equipo).nivel) }, iniciales(e.actor.nombre)),
        h('div', { class: 'globo' }, h('div', { class: 'cabecilla' }, h('b', {}, quienEs(e.actor)), ` · ${hora(e.cuando)}` + (deCliente ? '' : ' · visible para el cliente')), e.texto));
    case 'nota':
      return h('div', { class: 'ev nota' }, h('span', { class: 'avatar' }, icono('lock', 14)),
        h('div', { class: 'globo' }, h('div', { class: 'cabecilla' }, h('b', {}, 'Nota interna'), ` · ${quienEs(e.actor)} · ${cuando(e.cuando)}`, d.origen === 'ticketing' && [' · ', h('span', { class: 'chip contorno' }, 'escrita en ticketing')]), e.texto));
    case 'evidencia': {
      const ev = t.evidencias.find(x => x.id === d.evidenciaId) || { nombre: d.nombre, mime: d.mime, url: d.url, nota: e.texto };
      return h('div', { class: 'ev' + (deCliente ? '' : ' der') }, h('span', { class: 'avatar ' + (deCliente ? 'cliente' : '') }, icono('clip', 14)),
        h('div', { class: 'globo' },
          h('div', { class: 'cabecilla' }, h('b', {}, quienEs(e.actor)), ` adjunta una evidencia · ${hora(e.cuando)} · `, h('span', { class: 'chip ' + (e.publico ? 'contorno' : 'aviso') }, e.publico ? 'visible para el cliente' : 'interna')),
          e.texto && h('div', {}, e.texto),
          esImagen(d.mime) ? h('img', { src: d.url, alt: d.nombre, onclick: () => abrirVisor(ev) }) : h('button', { class: 'archivo', type: 'button', onclick: () => abrirVisor(ev) }, icono('archivo', 15), d.nombre)));
    }
    case 'kb_cliente':
      return linea('Antes de abrir el caso, la app le propuso al cliente: ', h('b', {}, d.articulos.map(a => a.id).join(', ')), ' · no lo resolvió');
    case 'kb_revision':
      return linea(icono('libro', 12), ' ', h('b', {}, d.articuloId), ` «${d.titulo}» · ${VEREDICTO[d.veredicto] || d.veredicto} · ${pila(e.actor.nombre)}`);
    case 'kb_enviado':
      return linea(icono('libro', 12), ` ${pila(e.actor.nombre)} envió al cliente `, h('b', {}, d.articuloId), ` «${d.titulo}»`);
    case 'tomado':
      return linea(h('b', {}, quienEs(e.actor)), d.dedicado ? ' recibe el caso ya asignado: es el técnico dedicado de este cliente' : ' se hace cargo del caso', d.relevaA ? ` (releva a ${d.relevaA})` : '', ` · ${hora(e.cuando)}`);
    case 'clasificado': {
      const cambios = [];
      if (d.antes.servicio !== d.despues.servicio) cambios.push(`servicio: ${servicio(d.antes.servicio).nombre} → ${servicio(d.despues.servicio).nombre}`);
      if (d.antes.tipo !== d.despues.tipo) cambios.push(`tipo: ${tipo(d.antes.tipo).tecnico} → ${tipo(d.despues.tipo).tecnico}`);
      if (d.antes.prioridad !== d.despues.prioridad) cambios.push(`prioridad: ${d.antes.prioridad} → ${d.despues.prioridad}`);
      if (!cambios.length) cambios.push('impacto y urgencia actualizados');
      return linea(icono('editar', 12), ' ', h('b', {}, 'Reclasificado'), ' · ' + cambios.join(' · ') + ` · ${pila(e.actor.nombre)}` + (e.texto ? ` · «${e.texto}»` : ''));
    }
    case 'escalado':
      return hitoEscalado(e);
    case 'espera':
      return linea(d.activa ? 'En espera de respuesta del cliente' : 'Se reanuda el trabajo', ` · ${pila(e.actor.nombre)}`);
    case 'video': {
      const textos = { inicio: 'Videoasistencia iniciada', fin: `Videoasistencia finalizada (${Math.max(1, Math.round((d.duracionSeg || 0) / 60))} min)`, rechazada: 'Videollamada rechazada', sin_respuesta: 'Videollamada sin respuesta' };
      return linea(icono('video', 12), ' ', h('b', {}, textos[d.fase] || 'Videoasistencia'), ` · ${hora(e.cuando)}`);
    }
    case 'resuelto':
      return h('div', { class: 'hito fin' },
        h('div', { class: 't' }, icono('check', 17), `Resuelto por ${quienEs(e.actor)}`, h('span', { class: 'chip ok' }, CFG.catalogo.codigosCierre.find(c => c.id === d.codigo)?.nombre || d.codigo)),
        h('dl', {}, h('dt', {}, 'Solución'), h('dd', {}, d.solucion),
          d.articuloId && [h('dt', {}, 'Artículo'), h('dd', {}, `${d.articuloId} · ${d.articuloTitulo}`)],
          e.texto !== d.solucion && [h('dt', {}, 'Al cliente'), h('dd', {}, e.texto)],
          h('dt', {}, 'Cuándo'), h('dd', {}, `${cuando(e.cuando)} · ${duracion((new Date(e.cuando) - new Date(t.creado)) / 60000)} desde la apertura`)));
    case 'reabierto':
      return linea(icono('alerta', 12), ' ', h('b', {}, 'Reabierto por el cliente'), `: «${e.texto}»`);
    case 'cerrado':
      return linea('El cliente confirma la solución · ', estrellas(d.puntuacion, 11), e.texto ? ` «${e.texto}»` : '');
    case 'sync':
      return linea(icono('enlace', 12), ' ', e.texto);
    default:
      return null;
  }
}

function tarjetaTraspaso(t) {
  const e = [...t.eventos].reverse().find(x => x.tipo === 'escalado');
  if (!e || e.datos.a.equipo !== t.equipo || !abierto(t)) return null;
  const d = e.datos;
  return h('div', { class: 'traspaso n' + t.nivel },
    h('h3', {}, icono('escalar', 16), `${d.devolucion ? 'Devuelto por' : 'Te llega de'} ${etiquetaEquipo(d.de.equipo)} · ${e.actor.nombre}`),
    h('p', { class: 'motivo' }, e.texto),
    h('pre', {}, d.resumen),
    h('div', { class: 'nada' }, icono('check', 14), 'Todo lo anterior viaja con el caso: no hace falta volver a preguntar al cliente.'));
}

// ---- Zona de trabajo ---------------------------------------------------------------------------------

function redactor(t) {
  const b = S.borrador[t.id] || (S.borrador[t.id] = { modo: 'respuesta', texto: '', publico: false });
  if (t.estado === 'cerrado') return h('div', { class: 'redactor tenue' }, 'Caso cerrado. El historial queda disponible para consulta.');
  const esNota = b.modo === 'nota';
  const enviar = async () => {
    const texto = b.texto.trim();
    if (!texto) return;
    b.texto = '';
    S.bajar = true;
    const r = await accion(`/api/tickets/${t.id}/${esNota ? 'notas' : 'mensajes'}`, { texto });
    if (!r) b.texto = texto;
    S.bajar = true;
    pintar();
  };
  const adjuntar = async archivos => {
    for (const f of archivos) {
      try { guardarTicket((await subirEvidencia(t.id, f, { nombre: f.name || `captura-${Date.now()}.png`, publico: b.publico })).ticket); }
      catch (e) { avisoError(e); }
    }
    S.bajar = true;
    pintar();
  };
  const input = h('input', { type: 'file', multiple: true, hidden: true, onchange: () => { adjuntar([...input.files]); input.value = ''; } });
  const modo = (id, ic, texto) => h('button', { class: ['modo', id, b.modo === id && 'activo'], type: 'button', onclick: () => { b.modo = id; pintar(); $('[data-fk^="red-"]', app)?.focus(); } }, icono(ic, 14), texto);
  return h('div', { class: 'redactor' + (esNota ? ' nota' : '') },
    h('div', { class: 'modos' }, modo('respuesta', 'chat', 'Responder al cliente'), modo('nota', 'lock', 'Nota interna'),
      h('span', { class: 'crece' }), h('span', { class: 'tenue', style: 'font-size:12px' }, esNota ? 'El cliente no la ve. Viaja con el caso a los siguientes niveles.' : 'El cliente la recibe en su app.')),
    h('textarea', { placeholder: esNota ? 'Qué has comprobado, qué has descubierto…' : `Escribe a ${pila(contacto(t.contactoId).nombre)}…`, value: b.texto, dataset: { fk: 'red-' + t.id },
      oninput: e => { b.texto = e.target.value; },
      onkeydown: e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); enviar(); } },
      onpaste: e => { const fs = [...(e.clipboardData ? e.clipboardData.files : [])]; if (fs.length) { e.preventDefault(); adjuntar(fs); } } }),
    h('div', { class: 'abajo' },
      h('button', { class: 'btn peq', type: 'button', onclick: () => input.click() }, icono('clip', 14), 'Adjuntar evidencia'), input,
      h('label', { class: 'marca' }, h('input', { type: 'checkbox', checked: b.publico, onchange: e => { b.publico = e.target.checked; } }), 'visible para el cliente'),
      h('span', { class: 'crece' }),
      h('span', { class: 'tenue', style: 'font-size:12px' }, 'Ctrl + Intro para enviar'),
      h('button', { class: 'btn ' + (esNota ? 'oscuro' : 'primario'), type: 'button', onclick: enviar }, icono(esNota ? 'lock' : 'enviar', 15), esNota ? 'Guardar nota' : 'Enviar')));
}

/** La herramienta de ticketing donde vive el caso: la del ticket externo o, si aún no se ha creado, la del cliente. */
function nombreHerramienta(t) {
  const id = (t.externo && t.externo.herramienta) || clienteDe(t.clienteId).ticketing;
  return (t.externo && t.externo.nombreHerramienta) || (CFG.herramientas || []).find(x => x.id === id)?.nombre || 'Ticketing';
}

function cabeceraCaso(t) {
  const e = equipo(t.equipo);
  const c = contacto(t.contactoId), cli = clienteDe(t.clienteId);
  const mio = puedoActuar(t);
  return h('div', { class: 'caso-cab' },
    h('div', { class: 'fila envuelve' },
      h('span', { class: 'mono', style: 'font-weight:700' }, t.id),
      t.externo ? h('a', { class: 'chip contorno mono', href: t.externo.url || '/ticketing/', target: '_blank', rel: 'noopener', title: `Ver en ${nombreHerramienta(t)} (simulada)` }, icono('enlace', 12), `${nombreHerramienta(t)} · ${t.externo.id}`)
        : h('span', { class: 'chip aviso', title: 'Pendiente de sincronizar con la herramienta de ticketing' }, icono('reloj', 12), 'Sin sincronizar'),
      chipEstado(t.estado), chipPrioridad(t.prioridad), h('span', { class: 'chip n' + e.nivel }, `Nivel ${e.nivel} · ${e.nombre}`), chipCanal(t.canal),
      h('span', { class: 'crece' }),
      h('div', { class: 'acciones' },
        mio && t.tecnico !== S.agenteId && h('button', { class: 'btn peq', type: 'button', onclick: () => accion(`/api/tickets/${t.id}/tomar`, {}, 'Caso asignado a ti') }, icono('usuario', 14), t.tecnico ? 'Relevar' : 'Tomar'),
        mio && h('button', { class: 'btn peq', type: 'button', onclick: () => accion(`/api/tickets/${t.id}/espera`, { activa: t.estado !== 'esperando_cliente' }) }, icono('reloj', 14), t.estado === 'esperando_cliente' ? 'Reanudar' : 'Esperar al cliente'),
        mio && h('button', { class: 'btn peq', type: 'button', onclick: () => video.llamar(t.id, { asunto: t.asunto, a: c.nombre }) }, icono('video', 14), 'Videoasistencia'),
        mio && e.nivel > 1 && h('button', { class: 'btn peq', type: 'button', title: 'El caso no es de tu equipo: vuelve al CAU para que lo dirija', onclick: () => abrirDevolucion(t) }, icono('izquierda', 14), 'Devolver al CAU'),
        mio && h('button', { class: 'btn peq oscuro', type: 'button', onclick: () => abrirEscalado(t) }, icono('escalar', 14), 'Escalar'),
        mio && h('button', { class: 'btn peq exito', type: 'button', onclick: () => abrirResolucion(t) }, icono('check', 14), 'Resolver'),
        abierto(t) && !esMio(t) && h('span', { class: 'lectura' }, icono('ojo', 14), `Solo lectura: lo lleva ${e.nombre}`))),
    h('h1', {}, t.asunto),
    h('div', { class: 'meta' }, `${c.nombre} (${c.cargo}) · ${cli.nombre} · abierto ${cuando(t.creado)}`,
      t.tecnico ? ` · lo lleva ${nombreAgente(t.tecnico)}` : abierto(t) ? ' · sin técnico asignado' : ''));
}

function zonaTrabajo(t) {
  if (!t) {
    return h('section', { class: 'trabajo' }, h('div', { class: 'bienvenida' }, h('div', {},
      icono('cascos', 44), h('h2', {}, `Hola, ${pila(yo().nombre)}`),
      h('p', {}, `Estás en ${etiquetaEquipo(yo().equipo)}. Elige un caso de la cola para empezar.`))));
  }
  return h('section', { class: 'trabajo' },
    cabeceraCaso(t),
    h('div', { class: 'historia', dataset: { sk: 'hist-' + t.id, skFin: '1' } }, tarjetaTraspaso(t), t.eventos.map(e => eventoTecnico(e, t))),
    redactor(t));
}

// ---- Columna de contexto -----------------------------------------------------------------------------

function tarjetaRuta(t) {
  return h('div', { class: 'tarjeta' }, h('h3', {}, icono('ruta', 14), 'Dónde ha estado el caso', h('span', { class: 'chip marca der' }, 'Flujo ' + t.flujo)),
    h('ol', { class: 'ruta' },
      t.ruta.map((r, i) => {
        const ultimo = i === t.ruta.length - 1;
        const e = equipo(r.equipo);
        return h('li', { class: `n${r.nivel}` + (ultimo && abierto(t) ? ' actual' : '') }, h('span', { class: 'nodo' }),
          h('b', {}, e.nombre), ' ', h('span', { class: 'chip n' + r.nivel }, 'N' + r.nivel),
          h('small', {}, `${e.nivel === 1 ? 'Servicios Gestionados' : depto(r.equipo).nombre} · ${hora(r.desde)}${r.hasta ? ' – ' + hora(r.hasta) + ' · ' + duracion((new Date(r.hasta) - new Date(r.desde)) / 60000) : ' · ahora'}`),
          r.motivo && h('div', { class: 'motivo' }, (r.por ? pila(nombreAgente(r.por)) + ': ' : '') + '«' + r.motivo + '»'));
      }),
      !abierto(t) && h('li', { class: 'fin' }, h('span', { class: 'nodo' }), h('b', {}, t.estado === 'cerrado' ? 'Cerrado por el cliente' : 'Resuelto'), h('small', {}, cuando(t.cerradoEn || t.resueltoEn)))));
}

function tarjetaSla(t) {
  const filas = [];
  if (t.sla.primeraRespuesta) filas.push(h('div', { class: 'par' }, h('span', {}, 'Primera respuesta'), h('span', {}, `en ${duracion((new Date(t.sla.primeraRespuesta) - new Date(t.creado)) / 60000)} `, icono('check', 12))));
  else { const p = plazo(t.sla.respuestaAntes); filas.push(h('div', { class: 'par' }, h('span', {}, 'Primera respuesta'), h('span', { class: 'sla ' + p.clase }, p.texto))); }
  if (abierto(t)) { const p = plazo(t.sla.resolucionAntes); filas.push(h('div', { class: 'par' }, h('span', {}, 'Resolución'), h('span', {}, cuando(t.sla.resolucionAntes) + ' · ', h('span', { class: 'sla ' + p.clase }, p.texto)))); }
  else filas.push(h('div', { class: 'par' }, h('span', {}, 'Resuelto'), h('span', {}, `en ${duracion((new Date(t.resueltoEn) - new Date(t.creado)) / 60000)} · ` + (t.resueltoEn <= t.sla.resolucionAntes ? 'dentro de plazo' : 'fuera de plazo'))));
  return h('div', { class: 'tarjeta' }, h('h3', {}, icono('reloj', 14), 'Compromisos'), filas);
}

function tarjetaClasificacion(t) {
  const r = S.reclasificando && S.reclasificando.id === t.id ? S.reclasificando : null;
  const cat = CFG.catalogo;
  if (r) {
    const sel1 = (campo, lista, nombre) => h('label', { class: 'campo' }, h('span', {}, nombre),
      h('select', { value: r[campo], dataset: { fk: 'rc-' + campo }, onchange: e => { r[campo] = e.target.value; } }, lista.map(o => h('option', { value: o.id }, o.tecnico || o.nombre))));
    return h('div', { class: 'tarjeta' }, h('h3', {}, icono('editar', 14), 'Reclasificar'),
      sel1('servicio', cat.servicios, 'Servicio'), sel1('tipo', cat.tipos, 'Tipo de incidencia'), sel1('impacto', cat.impactos, 'Impacto'), sel1('urgencia', cat.urgencias, 'Urgencia'),
      h('label', { class: 'campo' }, h('span', {}, 'Motivo del cambio'), h('input', { type: 'text', value: r.motivo, dataset: { fk: 'rc-motivo' }, oninput: e => { r.motivo = e.target.value; } })),
      h('div', { class: 'fila' },
        h('button', { class: 'btn peq primario', type: 'button', onclick: async () => { const x = r; S.reclasificando = null; await accion(`/api/tickets/${t.id}/clasificar`, x, 'Clasificación actualizada'); } }, 'Guardar'),
        h('button', { class: 'btn peq', type: 'button', onclick: () => { S.reclasificando = null; pintar(); } }, 'Cancelar')));
  }
  const auto = t.clasificacionAuto && (t.clasificacionAuto.servicio || t.clasificacionAuto.tipo);
  return h('div', { class: 'tarjeta' },
    h('h3', {}, icono('grid', 14), 'Clasificación',
      puedoActuar(t) && h('button', { class: 'btn peq fantasma der', type: 'button', onclick: () => { S.reclasificando = { id: t.id, servicio: t.servicio, tipo: t.tipo, impacto: t.impacto, urgencia: t.urgencia, motivo: '' }; pintar(); } }, 'Reclasificar')),
    h('div', { class: 'par' }, h('span', {}, 'Servicio'), h('span', {}, servicio(t.servicio).nombre)),
    h('div', { class: 'par' }, h('span', {}, 'Tipo'), h('span', {}, tipo(t.tipo).tecnico)),
    h('div', { class: 'par' }, h('span', {}, 'Impacto'), h('span', {}, cat.impactos.find(i => i.id === t.impacto).nombre)),
    h('div', { class: 'par' }, h('span', {}, 'Urgencia'), h('span', {}, cat.urgencias.find(u => u.id === t.urgencia).nombre)),
    auto && h('div', { class: 'fila tenue', style: 'font-size:12px;margin-top:6px' }, icono('rayo', 12), 'Deducida del texto del cliente: revísala.'));
}

/** Un artículo sugerido con lo que se ha hecho con él y los botones para dejar constancia. */
function filaKb(t, k, { compacto = false, alVeredicto = null } = {}) {
  const rev = k.revision;
  const act = puedoActuar(t);
  const marcar = alVeredicto || (v => accion(`/api/tickets/${t.id}/kb`, { articuloId: k.id, veredicto: v }));
  return h('div', { class: 'kb' + (rev ? ' hecho' : '') },
    h('button', { class: 'tit', type: 'button', onclick: () => abrirArticulo(k.id, t) }, k.id + ' · ' + k.titulo),
    h('div', { class: 'por' },
      h('span', { class: 'chip ' + (k.audiencia === 'cliente' ? 'contorno' : 'marca') }, k.audiencia === 'cliente' ? 'Apto para el cliente' : 'Uso interno'), ' ',
      k.coincide && k.coincide.length ? 'coincide: ' + k.coincide.join(', ') : 'mismo servicio',
      k.clienteLoVio && ' · el cliente ya lo consultó', k.fuente && [' ', chipFuente(k)]),
    rev ? h('div', { class: 'veredicto' }, icono(rev.veredicto === 'aplicado' ? 'check' : 'x', 13), `${VEREDICTO[rev.veredicto]} · ${pila(nombreAgente(rev.por))} (${equipo(rev.equipo)?.nombre || ''})`)
      : act && h('div', { class: 'botones' },
        h('button', { class: 'btn peq', type: 'button', onclick: () => marcar('aplicado') }, 'Aplicado, sigue igual'),
        h('button', { class: 'btn peq', type: 'button', onclick: () => marcar('no_aplica') }, 'No aplica'),
        !compacto && h('button', { class: 'btn peq exito', type: 'button', onclick: () => abrirResolucion(t, k.id) }, 'Lo resuelve')));
}

function tarjetaKb(t) {
  if (!abierto(t)) return null;
  const p = S.prop[t.id];
  return h('div', { class: 'tarjeta' },
    h('h3', {}, icono('libro', 14), 'Base de conocimiento', p && p.kbPendientes > 0 && h('span', { class: 'chip aviso der' }, `${p.kbPendientes} por revisar`)),
    !p ? h('p', { class: 'tenue' }, 'Buscando artículos…')
      : p.kb.length ? p.kb.map(k => filaKb(t, k))
        : h('p', { class: 'tenue' }, 'No hay artículos relacionados con este caso.'),
    h('button', { class: 'btn peq fantasma', type: 'button', onclick: () => buscarEnKb(t) }, icono('buscar', 13), 'Buscar otro artículo'));
}

function tarjetaEvidencias(t) {
  return h('div', { class: 'tarjeta' }, h('h3', {}, icono('clip', 14), `Evidencias (${t.evidencias.length})`),
    t.evidencias.length
      ? h('div', { class: 'evidencias' }, t.evidencias.map(e => miniatura(e, { sello: { texto: e.por.rol === 'cliente' ? 'Cliente' : e.publico ? pila(e.por.nombre) : 'Interna', clase: e.por.rol === 'cliente' ? 'marca' : e.publico ? '' : 'aviso' } })))
      : h('p', { class: 'tenue' }, 'El caso no tiene adjuntos todavía.'));
}

function tarjetaCliente(t) {
  const c = contacto(t.contactoId), cli = clienteDe(t.clienteId);
  const cubierto = cli.servicios.includes(t.servicio);
  return h('div', { class: 'tarjeta' }, h('h3', {}, icono('usuario', 14), 'Cliente'),
    h('div', { class: 'fila' }, h('span', { class: 'avatar cliente g' }, iniciales(c.nombre)), h('div', { class: 'crece' }, h('b', {}, c.nombre), h('div', { class: 'tenue', style: 'font-size:12.5px' }, c.cargo))),
    h('div', { class: 'par', style: 'margin-top:8px' }, h('span', {}, 'Empresa'), h('span', {}, cli.nombre)),
    h('div', { class: 'par' }, h('span', {}, 'Contrato'), h('span', {}, h('span', { class: 'chip ' + (cli.contrato === 'premium' ? 'marca' : '') }, CFG.catalogo.contratos[cli.contrato].nombre))),
    h('div', { class: 'par' }, h('span', {}, 'Horario'), h('span', {}, CFG.catalogo.contratos[cli.contrato].horario || '—')),
    h('div', { class: 'par' }, h('span', {}, 'Ticketing'), h('span', {}, nombreHerramienta(t))),
    cli.tecnicoDedicado && h('div', { class: 'par' }, h('span', {}, 'Técnico dedicado'), h('span', {}, `${nombreAgente(cli.tecnicoDedicado)} · ${equipo(agente(cli.tecnicoDedicado)?.equipo)?.nombre || ''}`)),
    h('div', { class: 'par' }, h('span', {}, 'Sector'), h('span', {}, cli.sector)),
    h('div', { class: 'par' }, h('span', {}, 'Teléfono'), h('span', {}, c.telefono)),
    h('div', { class: 'par' }, h('span', {}, 'Correo'), h('span', {}, c.email)),
    h('div', { class: 'servicios' }, cli.servicios.map(s => h('span', { class: 'chip ' + (s === t.servicio ? 'marca' : 'contorno') }, servicio(s).nombre))),
    !cubierto && h('div', { class: 'aviso-corr' }, icono('alerta', 15), `«${servicio(t.servicio).nombre}» no figura entre los servicios contratados: valida la cobertura antes de escalar.`));
}

function columnaContexto(t) {
  if (!t) return h('aside', { class: 'contexto' });
  return h('aside', { class: 'contexto', dataset: { sk: 'ctx-' + t.id } },
    tarjetaRuta(t), tarjetaKb(t), tarjetaEvidencias(t), tarjetaClasificacion(t), tarjetaSla(t), tarjetaCliente(t));
}

// ---- Diálogos ------------------------------------------------------------------------------------------

async function abrirArticulo(id, t) {
  let art;
  try { art = await articulo(id); } catch (e) { avisoError(e); return; }
  const ctl = abrirModal({
    titulo: `${art.id} · ${art.titulo}`, subtitulo: (art.audiencia === 'cliente' ? 'Apto para enviar al cliente' : 'Procedimiento de uso interno') + (art.fuente ? ` · fuente: ${art.fuente}` : ''),
    cuerpo: () => cuerpoArticulo(art),
    pie: () => {
      if (!t || !puedoActuar(t)) return h('button', { class: 'btn', type: 'button', onclick: () => ctl.cerrar() }, 'Cerrar');
      const hacer = (veredicto, texto) => async () => { ctl.cerrar(); await accion(`/api/tickets/${t.id}/kb`, { articuloId: art.id, veredicto }, texto); };
      return [
        art.audiencia === 'cliente' && h('button', { class: 'btn', type: 'button', onclick: hacer('enviado', 'Artículo enviado al cliente') }, icono('enviar', 14), 'Enviar al cliente'),
        h('button', { class: 'btn', type: 'button', onclick: hacer('no_aplica') }, 'No aplica'),
        h('button', { class: 'btn', type: 'button', onclick: hacer('aplicado') }, 'Aplicado, sigue igual'),
        h('button', { class: 'btn exito', type: 'button', onclick: () => { ctl.cerrar(); abrirResolucion(t, art.id); } }, icono('check', 14), 'Lo resuelve'),
      ];
    },
  });
}

function buscarEnKb(t) {
  const M = { q: '', lista: null };
  const buscar = espera(async () => {
    try { M.lista = (await api('/api/kb?' + new URLSearchParams(M.q.trim() ? { q: M.q, max: '8' } : { max: '30' }))).articulos; } catch { M.lista = []; }
    ctl.pintar();
  }, 220);
  const ctl = abrirModal({
    titulo: 'Base de conocimiento', subtitulo: 'Un solo buscador para los artículos de Confluence, SharePoint, la wiki interna y la herramienta de ticketing',
    cuerpo: () => [
      h('input', { type: 'search', placeholder: 'Busca por síntoma, servicio o palabra clave', value: M.q, dataset: { fk: 'kbq' }, oninput: e => { M.q = e.target.value; buscar(); } }),
      h('div', { style: 'margin-top:10px' }, M.lista == null ? h('p', { class: 'tenue' }, 'Cargando…') : M.lista.length ? M.lista.map(k =>
        h('div', { class: 'kb' }, h('button', { class: 'tit', type: 'button', onclick: () => { ctl.cerrar(); abrirArticulo(k.id, t); } }, k.id + ' · ' + k.titulo),
          h('div', { class: 'por' }, h('span', { class: 'chip ' + (k.audiencia === 'cliente' ? 'contorno' : 'marca') }, k.audiencia === 'cliente' ? 'Apto para el cliente' : 'Uso interno'), ' ', chipFuente(k), ' ', k.resumen))) : h('p', { class: 'tenue' }, 'Sin resultados.')),
    ],
  });
  buscar();
}

function abrirEscalado(t) {
  const M = { p: S.prop[t.id] || null, destino: null, tocado: false, motivo: '', motivoCorreccion: '', resumen: null, mensaje: null, rc: { servicio: t.servicio, tipo: t.tipo }, ninguno: false, ocupado: false };
  const cambiaClase = () => M.rc.servicio !== t.servicio || M.rc.tipo !== t.tipo;
  const fijarPropuesta = p => { M.p = p; if (!M.tocado) M.destino = p.regla ? p.regla.destino : null; };
  if (M.p) fijarPropuesta(M.p);

  async function recargar() {
    try {
      const actual = S.tickets.find(x => x.id === t.id) || t;
      const q = cambiaClase() ? '?' + new URLSearchParams({ servicio: M.rc.servicio, tipo: M.rc.tipo }) : '';
      fijarPropuesta(await api(`/api/tickets/${actual.id}/propuesta${q}`));
      ctl.pintar();
    } catch (e) { ctl.error = e.message; ctl.pintar(); }
  }

  async function veredicto(k, v) {
    try { guardarTicket(await api(`/api/tickets/${t.id}/kb`, { metodo: 'POST', cuerpo: { articuloId: k.id, veredicto: v } })); await recargar(); pintar(); }
    catch (e) { ctl.error = e.message; ctl.pintar(); }
  }

  async function enviar() {
    if (M.ocupado) return;
    M.ocupado = true; ctl.error = ''; ctl.pintar();
    try {
      const cuerpo = { destino: M.destino, motivo: M.motivo, motivoCorreccion: M.motivoCorreccion, kbNingunoAplica: M.ninguno };
      if (M.resumen != null) cuerpo.resumen = M.resumen;
      if (M.mensaje != null) cuerpo.mensajeCliente = M.mensaje;
      if (cambiaClase()) cuerpo.reclasificar = { servicio: M.rc.servicio, tipo: M.rc.tipo, motivo: M.motivo };
      const r = await api(`/api/tickets/${t.id}/escalar`, { metodo: 'POST', cuerpo });
      guardarTicket(r);
      ctl.cerrar();
      aviso(`${r.nivel < t.nivel ? 'Devuelto' : 'Escalado'} a ${etiquetaEquipo(r.equipo)}. El cliente ya lo ve en su app.`, { tipo: 'ok' });
      pintar();
    } catch (e) {
      M.ocupado = false;
      ctl.error = e.message;
      ctl.pintar();
    }
  }

  const GRUPOS = [
    ['Nivel 3', e => e.nivel === 3],
    ['Nivel 2 · Servicios Gestionados', e => e.nivel === 2 && e.departamento === 'sg'],
    ['Nivel 2 · Otros departamentos', e => e.nivel === 2 && e.departamento !== 'sg'],
    ['Nivel 1', e => e.nivel === 1],
  ];

  const ctl = abrirModal({
    titulo: `Escalar ${t.id}`, subtitulo: `Desde ${etiquetaEquipo(t.equipo)} · ${t.asunto}`, ancho: true,
    cuerpo: () => {
      const p = M.p;
      if (!p) return h('p', { class: 'tenue' }, 'Calculando la propuesta…');
      const pendientes = p.kb.filter(k => !k.revision).length;
      const elegido = p.destinos.find(d => d.id === M.destino) || null;
      const actual = S.tickets.find(x => x.id === t.id) || t;
      const devolucion = !!elegido && elegido.nivel < actual.nivel;
      const corregida = !!p.regla && !!elegido && !devolucion && p.regla.destino !== elegido.id;
      return [
        h('div', { class: 'paso-esc' },
          h('h3', {}, h('span', { class: 'num' }, '1'), 'Antes de escalar: ¿lo resuelve la base de conocimiento?',
            pendientes ? h('span', { class: 'chip aviso der' }, `${pendientes} por revisar`) : h('span', { class: 'chip ok der' }, icono('check', 12), 'Revisada')),
          p.kb.length ? p.kb.map(k => filaKb(actual, k, { compacto: true, alVeredicto: v => veredicto(k, v) }))
            : h('p', { class: 'tenue' }, 'No hay artículos relacionados con este caso: puedes escalar directamente.'),
          pendientes > 0 && h('label', { class: 'fila', style: 'margin-top:4px;font-size:13.5px' },
            h('input', { type: 'checkbox', checked: M.ninguno, onchange: e => { M.ninguno = e.target.checked; } }), 'He revisado los artículos pendientes y ninguno resuelve este caso')),

        h('div', { class: 'paso-esc' },
          h('h3', {}, h('span', { class: 'num' }, '2'), '¿Has descubierto que es otra cosa?', cambiaClase() && h('span', { class: 'chip marca der' }, 'Reclasificado')),
          h('div', { class: 'fila', style: 'gap:12px' },
            h('label', { class: 'campo crece', style: 'margin:0' }, h('span', {}, 'Servicio'),
              h('select', { value: M.rc.servicio, dataset: { fk: 'esc-serv' }, onchange: e => { M.rc.servicio = e.target.value; recargar(); } }, CFG.catalogo.servicios.map(s => h('option', { value: s.id }, s.nombre)))),
            h('label', { class: 'campo crece', style: 'margin:0' }, h('span', {}, 'Tipo de incidencia'),
              h('select', { value: M.rc.tipo, dataset: { fk: 'esc-tipo' }, onchange: e => { M.rc.tipo = e.target.value; recargar(); } }, CFG.catalogo.tipos.map(s => h('option', { value: s.id }, s.tecnico))))),
          h('p', { class: 'tenue', style: 'font-size:12.5px;margin-top:6px' }, 'Si lo cambias, las reglas vuelven a evaluarse con la nueva clasificación.')),

        h('div', { class: 'paso-esc' },
          h('h3', {}, h('span', { class: 'num' }, '3'), 'Destino'),
          p.regla
            ? h('label', { class: 'propuesta' + (M.destino === p.regla.destino ? '' : ' no') },
              h('input', { type: 'radio', name: 'destino', checked: M.destino === p.regla.destino, onchange: () => { M.destino = p.regla.destino; M.tocado = true; ctl.pintar(); } }),
              h('div', { class: 'cuerpo-p' },
                h('div', { class: 'fila envuelve' }, h('span', { class: 'chip marca' }, icono('reglas', 12), 'Propuesta de las reglas'), h('span', { class: 'dest' }, p.regla.destinoEtiqueta)),
                h('div', { class: 'regla' }, `${p.regla.reglaId} · ${p.regla.nombre} · porque ${p.regla.motivos.join(' y ')}`),
                p.regla.porque && h('div', { class: 'porque' }, p.regla.porque)))
            : h('div', { class: 'aviso-corr' }, icono('info', 15), 'Las reglas no proponen destino desde este punto: elige el equipo según tu criterio.'),
          h('div', { class: 'destinos' }, GRUPOS.map(([titulo, filtro]) => {
            const lista = p.destinos.filter(d => filtro(d) && !(p.regla && d.id === p.regla.destino));
            if (!lista.length) return null;
            return [h('div', { class: 'grupo-d' }, titulo), lista.map(d => h('label', { class: M.destino === d.id ? 'sel' : '' },
              h('input', { type: 'radio', name: 'destino', checked: M.destino === d.id, onchange: () => { M.destino = d.id; M.tocado = true; ctl.pintar(); } }),
              h('span', { class: 'crece' }, d.nombre, d.nivel > 1 && deptoDistinto(d.id) && h('span', { class: 'tenue' }, ' · ' + deptoDistinto(d.id))),
              d.alternativa && h('span', { class: 'chip contorno' }, 'alternativa')))];
          })),
          corregida && [
            h('div', { class: 'aviso-corr' }, icono('alerta', 15), h('span', {}, 'Vas a cambiar el destino que proponen las reglas. Tu criterio manda: explica por qué y servirá para mejorarlas.')),
            h('textarea', { placeholder: 'Por qué este caso no debe ir a ' + p.regla.destinoEtiqueta, value: M.motivoCorreccion, dataset: { fk: 'esc-corr' }, oninput: e => { M.motivoCorreccion = e.target.value; } }),
          ]),

        h('div', { class: 'paso-esc' },
          h('h3', {}, h('span', { class: 'num' }, '4'), 'Motivo del salto'),
          h('label', { class: 'campo' }, h('span', {}, 'Por qué lo escalas (lo verá el siguiente equipo)'),
            h('textarea', { placeholder: 'Qué has comprobado y por qué no puedes resolverlo desde aquí', value: M.motivo, dataset: { fk: 'esc-motivo' }, oninput: e => { M.motivo = e.target.value; } })),
          h('span', { class: 'etiqueta' }, 'Resumen de traspaso (se genera solo; puedes editarlo)'),
          M.resumen == null
            ? h('div', {}, h('div', { class: 'auto' }, p.resumen), h('button', { class: 'btn peq fantasma', type: 'button', onclick: () => { M.resumen = p.resumen; ctl.pintar(); } }, icono('editar', 13), 'Editar'))
            : h('textarea', { style: 'min-height:120px', value: M.resumen, dataset: { fk: 'esc-resumen' }, oninput: e => { M.resumen = e.target.value; } }),
          h('label', { class: 'campo', style: 'margin-top:10px' }, h('span', {}, 'Lo que verá el cliente en su app'),
            h('textarea', { value: M.mensaje != null ? M.mensaje : (elegido ? elegido.mensajeCliente : ''), dataset: { fk: 'esc-msg' }, oninput: e => { M.mensaje = e.target.value; } }))),
      ];
    },
    pie: () => {
      const elegido = M.p && M.p.destinos.find(d => d.id === M.destino);
      return [
        h('button', { class: 'btn', type: 'button', onclick: () => ctl.cerrar() }, 'Cancelar'),
        h('button', { class: 'btn oscuro', type: 'button', disabled: !elegido || M.ocupado, onclick: enviar }, icono('escalar', 15), elegido ? `${elegido.nivel < t.nivel ? 'Devolver' : 'Escalar'} a ${elegido.nombre} (nivel ${elegido.nivel})` : 'Elige un destino'),
      ];
    },
  });
  if (!M.p) recargar();
}

/**
 * Devolver al CAU: lo que hace un nivel 2 o 3 cuando ve que el caso no es suyo. No es un escalado:
 * el servidor no exige revisar la base de conocimiento ni explicar una corrección, y se mide aparte.
 */
function abrirDevolucion(t) {
  const M = { p: S.prop[t.id] || null, motivo: '', mensaje: null, ocupado: false };
  const cau = () => M.p && M.p.destinos.find(d => d.id === 'cau');
  const ctl = abrirModal({
    titulo: `Devolver ${t.id} al CAU`, subtitulo: `Desde ${etiquetaEquipo(t.equipo)} · ${t.asunto}`,
    cuerpo: () => [
      h('div', { class: 'aviso-corr' }, icono('info', 15), h('span', {}, 'El caso vuelve a la cola del CAU con todo su historial, sus notas y sus evidencias, para que lo dirija al equipo adecuado. No cuenta como corrección de las reglas.')),
      h('label', { class: 'campo', style: 'margin-top:10px' }, h('span', {}, 'Por qué no es de tu equipo (lo verá el CAU)'),
        h('textarea', { placeholder: 'Qué has comprobado y a quién crees que corresponde', value: M.motivo, dataset: { fk: 'dev-motivo' }, oninput: e => { M.motivo = e.target.value; } })),
      h('label', { class: 'campo' }, h('span', {}, 'Lo que verá el cliente en su app'),
        h('textarea', { value: M.mensaje != null ? M.mensaje : (cau() ? cau().mensajeCliente : ''), dataset: { fk: 'dev-msg' }, oninput: e => { M.mensaje = e.target.value; } })),
    ],
    pie: () => [
      h('button', { class: 'btn', type: 'button', onclick: () => ctl.cerrar() }, 'Cancelar'),
      h('button', { class: 'btn oscuro', type: 'button', disabled: M.ocupado, onclick: async () => {
        M.ocupado = true; ctl.error = ''; ctl.pintar();
        try {
          const cuerpo = { destino: 'cau', motivo: M.motivo };
          if (M.mensaje != null) cuerpo.mensajeCliente = M.mensaje;
          guardarTicket(await api(`/api/tickets/${t.id}/escalar`, { metodo: 'POST', cuerpo }));
          ctl.cerrar();
          aviso(`${t.id} devuelto al CAU. El cliente ya lo ve en su app.`, { tipo: 'ok' });
          pintar();
        } catch (e) { M.ocupado = false; ctl.error = e.message; ctl.pintar(); }
      } }, icono('izquierda', 15), 'Devolver al CAU'),
    ],
  });
  if (!M.p) api(`/api/tickets/${t.id}/propuesta`).then(p => { M.p = p; ctl.pintar(); }).catch(() => {});
}

function abrirResolucion(t, articuloId = '') {
  const p = S.prop[t.id];
  const candidatos = new Map();
  for (const k of (p ? p.kb : [])) candidatos.set(k.id, k.titulo);
  for (const r of t.kb.revisiones) if (!candidatos.has(r.articuloId)) candidatos.set(r.articuloId, '');
  if (articuloId && !candidatos.has(articuloId)) candidatos.set(articuloId, '');
  const M = { solucion: '', codigo: articuloId ? 'kb' : 'configuracion', articuloId, mensaje: '', ocupado: false };
  const ctl = abrirModal({
    titulo: `Resolver ${t.id}`, subtitulo: t.asunto,
    cuerpo: () => [
      h('label', { class: 'campo' }, h('span', {}, 'Solución aplicada'),
        h('textarea', { placeholder: 'Qué era y qué has hecho para resolverlo', value: M.solucion, dataset: { fk: 'res-sol' }, oninput: e => { M.solucion = e.target.value; } })),
      h('div', { class: 'fila', style: 'gap:12px;align-items:flex-start' },
        h('label', { class: 'campo crece' }, h('span', {}, 'Tipo de cierre'),
          h('select', { value: M.codigo, dataset: { fk: 'res-cod' }, onchange: e => { M.codigo = e.target.value; } }, CFG.catalogo.codigosCierre.map(c => h('option', { value: c.id }, c.nombre)))),
        h('label', { class: 'campo crece' }, h('span', {}, 'Artículo que lo resolvió'),
          h('select', { value: M.articuloId, dataset: { fk: 'res-art' }, onchange: e => { M.articuloId = e.target.value; if (M.articuloId) M.codigo = 'kb'; ctl.pintar(); } },
            h('option', { value: '' }, 'Ninguno'), [...candidatos].map(([id, titulo]) => h('option', { value: id }, titulo ? `${id} · ${titulo}` : id))))),
      h('label', { class: 'campo' }, h('span', {}, 'Mensaje para el cliente (opcional)'),
        h('textarea', { placeholder: 'Si lo dejas vacío, el cliente verá la solución tal como la has escrito', value: M.mensaje, dataset: { fk: 'res-msg' }, oninput: e => { M.mensaje = e.target.value; } }),
        h('small', {}, 'El cliente confirmará desde su app que todo funciona y valorará la atención.')),
    ],
    pie: () => [
      h('button', { class: 'btn', type: 'button', onclick: () => ctl.cerrar() }, 'Cancelar'),
      h('button', { class: 'btn exito', type: 'button', disabled: M.ocupado, onclick: async () => {
        M.ocupado = true; ctl.error = ''; ctl.pintar();
        try {
          guardarTicket(await api(`/api/tickets/${t.id}/resolver`, { metodo: 'POST', cuerpo: { solucion: M.solucion, codigo: M.codigo, articuloId: M.articuloId, mensajeCliente: M.mensaje } }));
          ctl.cerrar();
          aviso(`${t.id} resuelto. Pendiente de que el cliente lo confirme.`, { tipo: 'ok' });
          S.bajar = true;
          pintar();
        } catch (e) { M.ocupado = false; ctl.error = e.message; ctl.pintar(); }
      } }, icono('check', 15), 'Marcar como resuelto'),
    ],
  });
}

function registrarLlamada() {
  const M = { contactoId: CFG.clientes[0].contactos[0].id, descripcion: '', servicio: '', tipo: '', elegido: {}, impacto: 'usuario', urgencia: 'media', kb: [], ocupado: false };
  const analizar = espera(async () => {
    const texto = M.descripcion.trim();
    if (texto.length < 10) { M.kb = []; ctl.pintar(); return; }
    try {
      const pista = await api('/api/clasificar', { metodo: 'POST', cuerpo: { texto } });
      if (!M.elegido.servicio) M.servicio = pista.servicio || '';
      if (!M.elegido.tipo) M.tipo = pista.tipo || '';
      const q = new URLSearchParams({ q: texto, max: '3' });
      if (M.servicio) q.set('servicio', M.servicio);
      if (M.tipo) q.set('tipo', M.tipo);
      M.kb = (await api('/api/kb?' + q)).articulos;
      ctl.pintar();
    } catch { /* sin sugerencias */ }
  }, 350);
  const seg = (campo, opciones) => h('div', { class: 'segmentos' }, opciones.map(o =>
    h('button', { class: 'chip-btn' + (M[campo] === o.id ? ' activo' : ''), type: 'button', onclick: () => { M[campo] = o.id; ctl.pintar(); } }, o.nombre)));
  const ctl = abrirModal({
    titulo: 'Registrar una llamada', subtitulo: 'Abre el caso en nombre del cliente mientras hablas con él. Lo verá en su app al momento.',
    cuerpo: () => [
      h('label', { class: 'campo' }, h('span', {}, 'Quién llama'),
        h('select', { value: M.contactoId, dataset: { fk: 'll-contacto' }, onchange: e => { M.contactoId = e.target.value; } },
          CFG.clientes.map(c => h('optgroup', { label: c.nombre }, c.contactos.map(k => h('option', { value: k.id }, `${k.nombre} · ${k.cargo}`)))))),
      h('label', { class: 'campo' }, h('span', {}, 'Qué le ocurre'),
        h('textarea', { placeholder: 'Con las palabras del cliente', value: M.descripcion, dataset: { fk: 'll-desc' }, oninput: e => { M.descripcion = e.target.value; analizar(); } })),
      h('div', { class: 'fila', style: 'gap:12px' },
        h('label', { class: 'campo crece' }, h('span', {}, 'Servicio'),
          h('select', { value: M.servicio, dataset: { fk: 'll-serv' }, onchange: e => { M.servicio = e.target.value; M.elegido.servicio = true; analizar(); } }, h('option', { value: '' }, 'Deducir del texto'), CFG.catalogo.servicios.map(s => h('option', { value: s.id }, s.nombre)))),
        h('label', { class: 'campo crece' }, h('span', {}, 'Tipo'),
          h('select', { value: M.tipo, dataset: { fk: 'll-tipo' }, onchange: e => { M.tipo = e.target.value; M.elegido.tipo = true; analizar(); } }, h('option', { value: '' }, 'Deducir del texto'), CFG.catalogo.tipos.map(s => h('option', { value: s.id }, s.tecnico))))),
      h('div', { class: 'campo' }, h('span', {}, 'A quién afecta'), seg('impacto', CFG.catalogo.impactos)),
      h('div', { class: 'campo' }, h('span', {}, '¿Puede trabajar?'), seg('urgencia', CFG.catalogo.urgencias)),
      M.kb.length > 0 && h('div', {}, h('span', { class: 'etiqueta' }, 'La base de conocimiento ya tiene algo para esto'),
        M.kb.map(k => h('div', { class: 'kb' }, h('button', { class: 'tit', type: 'button', onclick: () => abrirArticulo(k.id, null) }, k.id + ' · ' + k.titulo), h('div', { class: 'por' }, k.resumen)))),
    ],
    pie: () => [
      h('button', { class: 'btn', type: 'button', onclick: () => ctl.cerrar() }, 'Cancelar'),
      h('button', { class: 'btn primario', type: 'button', disabled: M.ocupado, onclick: async () => {
        M.ocupado = true; ctl.error = ''; ctl.pintar();
        try {
          const cuerpo = { canal: 'telefono', contactoId: M.contactoId, descripcion: M.descripcion, impacto: M.impacto, urgencia: M.urgencia };
          if (M.servicio) cuerpo.servicio = M.servicio;
          if (M.tipo) cuerpo.tipo = M.tipo;
          const t = await api('/api/tickets', { metodo: 'POST', cuerpo });
          guardarTicket(t);
          ctl.cerrar();
          seleccionar(t.id);
        } catch (e) { M.ocupado = false; ctl.error = e.message; ctl.pintar(); }
      } }, icono('telefono', 15), 'Abrir el caso'),
    ],
  });
}

// ---- Pintado y arranque ------------------------------------------------------------------------------

function pintar() {
  if (!CFG.listo || !S.agenteId) return;
  const t = sel();
  repintar(app, () => [
    barraSuperior(),
    h('div', { class: ['zona', INCRUSTADA && t && 'sin-cola', !t && 'sin-caso'] }, columnaCola(), zonaTrabajo(t), columnaContexto(t)),
  ]);
  if (S.bajar) {
    S.bajar = false;
    const c = $('.historia', app);
    if (c) c.scrollTop = c.scrollHeight;
  }
}

async function iniciar() {
  try {
    await cargarArranque();
  } catch {
    app.replaceChildren(h('div', { class: 'cargando' }, 'No se pudo conectar con el servidor.'));
    return;
  }
  video = crearVideollamada({
    contenedor: document.body, simular: params.get('camara') === 'simulada',
    alCapturar: async (blob, ticketId) => {
      const r = await subirEvidencia(ticketId, blob, { nombre: `videoasistencia-${hora(new Date().toISOString()).replace(':', '')}.png`, nota: 'Fotograma de la videoasistencia', publico: true, origen: 'video' });
      guardarTicket(r.ticket);
      aviso('Fotograma guardado como evidencia del caso.', { tipo: 'ok' });
      pintar();
    },
  });
  await entrarComo(params.get('agente') || leerLocal('ia-agente') || 'laura');
  const inicial = params.get('ticket') || location.hash.slice(1);
  if (inicial) S.selId = inicial;
  pintar();
  setInterval(() => { const a = document.activeElement; if (!(a && a.matches && a.matches('textarea, input, select')) && !$('.modal-fondo')) pintar(); }, 30000);

  // La demo guiada controla esta pantalla cuando va incrustada.
  window.addEventListener('message', async e => {
    if (e.origin !== location.origin || !e.data || e.data.canal !== 'ia-demo') return;
    const m = e.data;
    if (m.accion === 'ver') {
      if (m.agente && m.agente !== S.agenteId) await entrarComo(m.agente);
      S.filtro.cola = 'todos';
      seleccionar(m.ticket || null);
    } else if (m.accion === 'video-llamar') {
      const t = sel();
      if (t) video.llamar(t.id, { asunto: t.asunto, a: contacto(t.contactoId).nombre });
    } else if (m.accion === 'video-capturar') {
      video.capturar().catch(() => {});
    } else if (m.accion === 'video-colgar') {
      video.colgar();
    }
  });
  if (window.parent !== window) window.parent.postMessage({ canal: 'ia-demo', accion: 'lista', quien: 'tecnico' }, location.origin);
}

iniciar();
