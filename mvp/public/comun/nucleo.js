// Núcleo compartido por todas las pantallas: construcción de DOM, API, tiempo real,
// avisos, modales, formatos y los componentes comunes de un caso. Sin dependencias.

// ---- Iconos (Feather, licencia MIT) ---------------------------------------------------------
const ICONOS = {
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  telefono: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>',
  'video-off': '<path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/><line x1="1" y1="1" x2="23" y2="23"/>',
  email: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><path d="M9.5 9.2c.3 2.2 1.9 4 4.2 4.9l1-1.1 1.6.7"/>',
  formulario: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>',
  clip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  camara: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  enviar: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  reloj: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  usuario: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  buscar: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  libro: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  campana: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  derecha: '<polyline points="9 18 15 12 9 6"/>',
  izquierda: '<polyline points="15 18 9 12 15 6"/>',
  abajo: '<polyline points="6 9 12 15 18 9"/>',
  micro: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
  'micro-off': '<line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  recargar: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
  girar: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  imagen: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  archivo: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  alerta: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  estrella: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor"/>',
  inicio: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  mas: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  externo: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3" fill="currentColor"/>',
  escalar: '<polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/>',
  flecha: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  editar: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  ruta: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  reglas: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  enlace: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  barras: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
  pulgar: '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
  movil: '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
  cascos: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
  rayo: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  ojo: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  server: '<rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  nota: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
  logo: '<rect x="5.8" y="1.6" width="9" height="12" rx="4.5" stroke="#7047eb" stroke-width="2.2"/><rect x="9.2" y="9.3" width="9" height="12" rx="4.5" stroke="#70e3c0" stroke-width="2.2"/><path d="M11 13.54A4.5 4.5 0 0 1 7.59 12.69" stroke="#7047eb" stroke-width="2.2" stroke-linecap="butt"/>',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

export function icono(nombre, tam = 18) {
  const s = document.createElementNS(SVG_NS, 'svg');
  const at = { viewBox: '0 0 24 24', width: tam, height: tam, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'ico', 'aria-hidden': 'true' };
  for (const k in at) s.setAttribute(k, at[k]);
  s.innerHTML = ICONOS[nombre] || ICONOS.info; // constantes de este fichero: nunca texto del usuario
  return s;
}

// ---- Construcción de DOM ------------------------------------------------------------------------

const PROPIEDADES = new Set(['checked', 'disabled', 'selected', 'muted', 'autoplay', 'playsInline', 'hidden', 'readOnly', 'multiple', 'srcObject', 'open', 'indeterminate']);

function agregar(el, hijos) {
  for (const c of hijos) {
    if (c == null || c === false || c === true) continue;
    if (Array.isArray(c)) agregar(el, c);
    else el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
}

/** h('div', {class, onclick, ...}, hijos…) — todo texto entra como nodo de texto, nunca como HTML. */
export function h(etiqueta, props, ...hijos) {
  const el = document.createElement(etiqueta);
  let valor;
  if (props) {
    for (const k in props) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
      else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v); }
      else if (k === 'value') valor = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (PROPIEDADES.has(k)) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  agregar(el, hijos);
  if (valor !== undefined) el.value = valor;
  return el;
}

export const $ = (sel, raiz = document) => raiz.querySelector(sel);

/**
 * Vuelve a pintar un contenedor conservando lo que el usuario tiene entre manos: el campo con
 * el foco (data-fk), la posición del cursor y el desplazamiento de las zonas marcadas (data-sk).
 */
export function repintar(contenedor, construir) {
  const act = document.activeElement;
  let clave = null, ini = null, fin = null;
  if (act && contenedor.contains(act) && act.dataset && act.dataset.fk) {
    clave = act.dataset.fk;
    try { ini = act.selectionStart; fin = act.selectionEnd; } catch { /* no es un campo de texto */ }
  }
  // data-sk-fin marca las zonas tipo chat: si estaban al final, siguen al final cuando llega algo nuevo.
  const zonas = [...contenedor.querySelectorAll('[data-sk]')].map(e => [e.dataset.sk, e.scrollTop, !!e.dataset.skFin && e.scrollHeight - e.scrollTop - e.clientHeight < 60]);
  const nodos = [];
  agregar({ append: n => nodos.push(n) }, [construir()]);
  contenedor.replaceChildren(...nodos);
  for (const [k, arriba, alFinal] of zonas) {
    const e = contenedor.querySelector(`[data-sk="${k}"]`);
    if (e) e.scrollTop = alFinal ? e.scrollHeight : arriba;
  }
  if (clave) {
    const e = contenedor.querySelector(`[data-fk="${clave}"]`);
    if (e) {
      e.focus({ preventScroll: true });
      if (ini != null) { try { e.setSelectionRange(ini, fin); } catch { /* select, casilla… */ } }
    }
  }
}

export function espera(fn, ms) {
  let t = null;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// ---- Identidad, API y tiempo real ------------------------------------------------------------

let identidad = null;
export const PEER = 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function fijarIdentidad(i) { identidad = i; }
export const yo = () => identidad;

export async function api(ruta, { metodo = 'GET', cuerpo, como } = {}) {
  const ident = como === undefined ? identidad : como;
  const cab = {};
  if (ident) { cab['X-IA-Rol'] = ident.rol; cab['X-IA-Id'] = ident.id; }
  if (cuerpo !== undefined) cab['Content-Type'] = 'application/json';
  let r;
  try {
    r = await fetch(ruta, { method: metodo, headers: cab, body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined });
  } catch {
    throw new Error('No hay conexión con el servidor.');
  }
  let datos = null;
  try { datos = await r.json(); } catch { /* sin cuerpo */ }
  if (!r.ok) {
    const e = new Error((datos && datos.error) || `Error ${r.status}`);
    e.status = r.status;
    e.datos = datos;
    throw e;
  }
  return datos;
}

/** Sube un archivo (File o Blob) como evidencia de un caso. */
export async function subirEvidencia(ticketId, archivo, { nombre, nota = '', publico = false, origen = '' } = {}) {
  const q = new URLSearchParams();
  if (nota) q.set('nota', nota);
  if (publico) q.set('publico', '1');
  if (origen) q.set('origen', origen);
  const r = await fetch(`/api/tickets/${ticketId}/evidencias?${q}`, {
    method: 'POST',
    headers: { 'X-IA-Rol': identidad.rol, 'X-IA-Id': identidad.id, 'Content-Type': archivo.type || 'application/octet-stream', 'X-IA-Nombre': encodeURIComponent(nombre || archivo.name || 'archivo') },
    body: archivo,
  });
  const datos = await r.json().catch(() => null);
  if (!r.ok) throw new Error((datos && datos.error) || 'No se pudo adjuntar el archivo.');
  return datos;
}

/** Conexión en vivo con reconexión automática. `alConectar` se llama en cada (re)conexión: es el momento de recargar datos. */
export function conectarVivo({ alRecibir, alConectar, alCambiarEstado }) {
  let ws = null, intento = 0, cerrado = false;
  function abrir() {
    if (!identidad) return;
    const u = new URL('/api/vivo', location.href);
    u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    u.searchParams.set('rol', identidad.rol);
    u.searchParams.set('id', identidad.id);
    u.searchParams.set('peer', PEER);
    const actual = new WebSocket(u);
    ws = actual;
    actual.onopen = () => { intento = 0; if (alCambiarEstado) alCambiarEstado(true); if (alConectar) alConectar(); };
    actual.onmessage = ev => {
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      try { alRecibir(m); } catch (e) { console.error(e); }
    };
    actual.onclose = () => {
      if (ws !== actual || cerrado) return;
      if (alCambiarEstado) alCambiarEstado(false);
      setTimeout(abrir, Math.min(5000, 400 * 2 ** intento++));
    };
    actual.onerror = () => { try { actual.close(); } catch { /* ya cerrado */ } };
  }
  abrir();
  return {
    /** Cierra y vuelve a abrir (por ejemplo, al cambiar de persona en la demo). */
    reconectar() { const viejo = ws; ws = null; try { if (viejo) viejo.close(); } catch { /* ya cerrado */ } intento = 0; abrir(); },
    cerrar() { cerrado = true; try { if (ws) ws.close(); } catch { /* ya cerrado */ } },
  };
}

// ---- Configuración (equipos, catálogo, clientes) ----------------------------------------------

export const CFG = { listo: false, idx: null };

export async function cargarArranque() {
  const a = await api('/api/arranque', { como: null });
  Object.assign(CFG, a, { listo: true });
  CFG.idx = {
    equipo: new Map(a.equipos.map(e => [e.id, e])),
    depto: new Map(a.departamentos.map(d => [d.id, d])),
    agente: new Map(a.agentes.map(x => [x.id, x])),
    cliente: new Map(a.clientes.map(c => [c.id, c])),
    contacto: new Map(a.clientes.flatMap(c => c.contactos.map(k => [k.id, { ...k, clienteId: c.id }]))),
    servicio: new Map(a.catalogo.servicios.map(s => [s.id, s])),
    tipo: new Map(a.catalogo.tipos.map(t => [t.id, t])),
    canal: new Map(a.catalogo.canales.map(c => [c.id, c])),
  };
  return CFG;
}

export const equipo = id => CFG.idx.equipo.get(id);
export const agente = id => CFG.idx.agente.get(id);
export const clienteDe = id => CFG.idx.cliente.get(id);
export const contacto = id => CFG.idx.contacto.get(id);
export const servicio = id => CFG.idx.servicio.get(id);
export const tipo = id => CFG.idx.tipo.get(id);
export const depto = equipoId => CFG.idx.depto.get(equipo(equipoId)?.departamento);
export const nombreCanal = id => CFG.idx.canal.get(id)?.nombre || id;
/** El canal dentro de una frase: en minúscula, salvo las marcas («por teléfono», «por WhatsApp»). */
export const canalEnFrase = id => { const n = nombreCanal(id); return n === 'WhatsApp' ? n : n.toLowerCase(); };

/** Nombre del departamento, o '' cuando el equipo se llama igual (departamentos con un solo equipo). */
export function deptoDistinto(equipoId) {
  const e = equipo(equipoId);
  const d = depto(equipoId)?.nombre || '';
  return e && d.toLowerCase() === e.nombre.toLowerCase() ? '' : d;
}

export function etiquetaEquipo(id) {
  const e = equipo(id);
  if (!e) return id;
  if (e.nivel === 1) return `${e.nombre} (nivel 1)`;
  const d = deptoDistinto(id);
  return `${e.nombre}${d ? ' · ' + d : ''} (nivel ${e.nivel})`;
}

// ---- Formatos ------------------------------------------------------------------------------------

const fHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
const fDia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const medianoche = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export const hora = iso => fHora.format(new Date(iso));

export function cuando(iso) {
  const d = new Date(iso);
  const dias = Math.round((medianoche(new Date()) - medianoche(d)) / 864e5);
  if (dias === 0) return 'hoy, ' + hora(iso);
  if (dias === 1) return 'ayer, ' + hora(iso);
  if (dias === -1) return 'mañana, ' + hora(iso);
  return fDia.format(d) + ', ' + hora(iso);
}

export function hace(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'ahora mismo';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'ayer' : `hace ${d} días`;
}

export function duracion(min) {
  min = Math.max(0, Math.round(min));
  if (min < 60) return `${min} min`;
  const hh = Math.floor(min / 60), m = min % 60;
  if (hh < 24) return m ? `${hh} h ${m} min` : `${hh} h`;
  const d = Math.floor(hh / 24);
  return hh % 24 ? `${d} d ${hh % 24} h` : `${d} d`;
}

/** Cuánto queda (o cuánto hace que venció) un compromiso de SLA. */
export function plazo(iso) {
  const min = (new Date(iso).getTime() - Date.now()) / 60000;
  if (min < 0) return { texto: 'vencido hace ' + duracion(-min), clase: 'peligro', vencido: true };
  return { texto: 'quedan ' + duracion(min), clase: min < 60 ? 'aviso' : 'ok', vencido: false };
}

export function tamano(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return Math.round(bytes / 1024) + ' KB';
  return (bytes / 1048576).toFixed(1).replace('.', ',') + ' MB';
}

export const iniciales = nombre => String(nombre || '?').split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase();
export const pila = nombre => String(nombre || '').split(' ')[0];

// ---- Etiquetas y chips --------------------------------------------------------------------------

export const ESTADO = { abierto: 'En cola', en_curso: 'En curso', esperando_cliente: 'Esperando al cliente', resuelto: 'Resuelto', cerrado: 'Cerrado' };
export const ESTADO_CLIENTE = { abierto: 'En cola', en_curso: 'En curso', esperando_cliente: 'Esperando tu respuesta', resuelto: 'Resuelto · confírmalo', cerrado: 'Cerrado' };
export const ICONO_CANAL = { chat: 'chat', video: 'video', telefono: 'telefono', whatsapp: 'whatsapp', email: 'email', formulario: 'formulario' };

export const chipEstado = (estado, paraCliente = false) => h('span', { class: 'chip ' + estado }, h('span', { class: 'punto' }), (paraCliente ? ESTADO_CLIENTE : ESTADO)[estado] || estado);
export const chipPrioridad = p => h('span', { class: 'chip ' + p, title: 'Prioridad ' + (CFG.catalogo.prioridades[p]?.nombre || p) }, p + ' · ' + (CFG.catalogo.prioridades[p]?.nombre || ''));
export const chipNivel = nivel => h('span', { class: 'chip n' + nivel }, 'Nivel ' + nivel);
export const chipCanal = canal => h('span', { class: 'chip contorno', title: 'Canal de entrada' }, icono(ICONO_CANAL[canal] || 'chat', 13), nombreCanal(canal));

export function estrellas(n, tam = 15) {
  return h('span', { class: 'estrellas', title: `${n} de 5` }, [1, 2, 3, 4, 5].map(i => h('span', { class: i <= n ? '' : 'off' }, icono('estrella', tam))));
}

// ---- Avisos ---------------------------------------------------------------------------------------

let cajaAvisos = null;
export function fijarCajaAvisos(el) { cajaAvisos = el; }

export function aviso(texto, { tipo = '', ms = 4500, alPulsar } = {}) {
  if (!cajaAvisos) { cajaAvisos = h('div', { id: 'avisos' }); document.body.append(cajaAvisos); }
  const ic = tipo === 'error' ? 'alerta' : tipo === 'ok' ? 'check' : 'campana';
  const el = h('button', { class: 'aviso ' + tipo, type: 'button', onclick: () => { el.remove(); if (alPulsar) alPulsar(); } }, icono(ic, 16), h('span', {}, texto));
  cajaAvisos.append(el);
  while (cajaAvisos.children.length > 3) cajaAvisos.firstChild.remove();
  setTimeout(() => el.remove(), ms);
  return el;
}

export const avisoError = e => aviso(e && e.message ? e.message : String(e), { tipo: 'error', ms: 6500 });

// ---- Modales --------------------------------------------------------------------------------------

/**
 * Abre un modal. `cuerpo(ctl)` y `pie(ctl)` devuelven nodos y se vuelven a llamar con ctl.pintar().
 * ctl = { cerrar, pintar, error }
 */
export function abrirModal({ titulo, subtitulo, ancho = false, clase = '', cuerpo, pie, alCerrar, contenedor }) {
  const zonaCuerpo = h('div', { class: 'modal-cuerpo' });
  const zonaPie = h('div', { class: 'modal-pie' });
  const caja = h('div', { class: ['modal', ancho && 'ancho', clase], role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo || 'Diálogo' },
    titulo && h('div', { class: 'modal-cab' },
      h('div', { class: 'crece' }, h('h2', {}, titulo), subtitulo && h('p', {}, subtitulo)),
      h('button', { class: 'btn fantasma icono', type: 'button', 'aria-label': 'Cerrar', onclick: () => ctl.cerrar() }, icono('x'))),
    zonaCuerpo, pie && zonaPie);
  const fondo = h('div', { class: 'modal-fondo', onmousedown: e => { if (e.target === fondo) ctl.cerrar(); } }, caja);
  const tecla = e => { if (e.key === 'Escape') ctl.cerrar(); };
  const ctl = {
    error: '',
    abierto: true,
    pintar() {
      if (!ctl.abierto) return;
      repintar(zonaCuerpo, () => cuerpo(ctl));
      if (pie) repintar(zonaPie, () => [ctl.error && h('span', { class: 'error' }, ctl.error), pie(ctl)]);
    },
    cerrar() {
      if (!ctl.abierto) return;
      ctl.abierto = false;
      fondo.remove();
      document.removeEventListener('keydown', tecla);
      if (alCerrar) alCerrar();
    },
  };
  document.addEventListener('keydown', tecla);
  (contenedor || document.body).append(fondo);
  ctl.pintar();
  const primero = caja.querySelector('[autofocus], textarea, input:not([type=hidden]), select');
  if (primero) primero.focus({ preventScroll: true });
  return ctl;
}

// ---- Evidencias -----------------------------------------------------------------------------------

export const esImagen = mime => /^image\//.test(mime || '');

export function miniatura(ev, { contenedor, sello } = {}) {
  return h('button', { class: 'evi', type: 'button', title: ev.nombre, onclick: () => abrirVisor(ev, contenedor) },
    h('div', { class: 'evi-vista' }, esImagen(ev.mime) ? h('img', { src: ev.url, alt: ev.nombre, loading: 'lazy' }) : icono('archivo', 26)),
    sello && h('span', { class: 'chip sello ' + (sello.clase || '') }, sello.texto),
    h('div', { class: 'evi-pie' }, h('b', {}, ev.nombre), h('span', {}, ev.nota || tamano(ev.tamano || 0))));
}

export function abrirVisor(ev, contenedor) {
  const esTexto = /^text\//.test(ev.mime || '');
  let texto = null;
  const ctl = abrirModal({
    clase: 'visor', contenedor,
    cuerpo: () => [
      h('div', { class: 'visor-cab' },
        h('div', { class: 'crece' }, h('b', {}, ev.nombre), ' ', h('span', {}, [ev.nota, ev.tamano ? tamano(ev.tamano) : ''].filter(Boolean).join(' · '))),
        h('a', { class: 'btn peq', href: ev.url, target: '_blank', rel: 'noopener' }, icono('externo', 14), 'Abrir'),
        h('button', { class: 'btn peq', type: 'button', onclick: () => ctl.cerrar() }, icono('x', 14), 'Cerrar')),
      esImagen(ev.mime) ? h('img', { src: ev.url, alt: ev.nombre })
        : esTexto ? h('pre', {}, texto == null ? 'Cargando…' : texto)
          : h('div', { class: 'vacio' }, icono('archivo', 30), h('p', {}, 'Este tipo de archivo se abre en una pestaña nueva.')),
    ],
  });
  if (esTexto) {
    fetch(ev.url).then(r => r.text()).then(t => { texto = t.slice(0, 200000); ctl.pintar(); }).catch(() => { texto = 'No se pudo cargar el archivo.'; ctl.pintar(); });
  }
  return ctl;
}

// ---- Base de conocimiento ----------------------------------------------------------------------

export function cuerpoArticulo(art) {
  return [
    h('p', { class: 'tenue' }, art.resumen),
    h('ol', { class: 'kb-pasos' }, art.pasos.map(p => h('li', {}, p))),
    art.nota && h('div', { class: 'kb-nota' }, icono('info', 14), ' ', art.nota),
  ];
}

const cacheKb = new Map();
export async function articulo(id) {
  if (!cacheKb.has(id)) cacheKb.set(id, await api('/api/kb/' + id));
  return cacheKb.get(id);
}
