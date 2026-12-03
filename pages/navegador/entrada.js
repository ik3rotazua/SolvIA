// El servidor del MVP, dentro del navegador.
// GitHub Pages solo sirve ficheros, así que el servidor (mvp/server.js y mvp/src/, sin tocar) corre aquí,
// en un worker compartido por todas las pestañas de la página. Los módulos de Node que usa se sustituyen
// por los de shims/ al generar el sitio (pages/build.mjs). Las páginas le hablan a través de puente.js.
import './shims/globales.js';
import { vfs, cargarPersistido } from './shims/fs.js';
import { servidores } from './shims/http.js';

const AQUI = new URL('.', import.meta.url);                            // …/_srv/
const RAIZ = decodeURIComponent(AQUI.pathname).replace(/\/$/, '');     // donde el servidor cree que está instalado
const BASE = RAIZ.replace(/\/_srv$/, '');                              // '' o '/<repositorio>' en GitHub Pages
const INTERNO = 'http://127.0.0.1:4600';                               // como se llama el servidor a sí mismo
const CONFIG = ['organizacion', 'catalogo', 'clientes', 'reglas', 'kb'];
const CARPETAS_PUBLICAS = /^\/(cliente|tecnico|panel|demo|ticketing|comun|demo-assets)\//;

// ---- Peticiones: de mensaje a (req, res) de Node ------------------------------------------

const enMinusculas = cab => Object.fromEntries(Object.entries(cab || {}).map(([k, v]) => [k.toLowerCase(), String(v)]));

function despachar({ metodo, ruta, cabeceras, cuerpo }) {
  return new Promise(ok => {
    const oyentes = {};
    let emitido = false;
    const req = {
      method: metodo, url: ruta, headers: enMinusculas(cabeceras),
      on(nombre, fn) {
        oyentes[nombre] = fn;
        // El cuerpo se entrega cuando el servidor termina de suscribirse, como haría un socket.
        if (nombre === 'end' && !emitido) {
          emitido = true;
          queueMicrotask(() => {
            if (cuerpo && cuerpo.length && oyentes.data) oyentes.data(Buffer.from(cuerpo));
            oyentes.end();
          });
        }
        return req;
      },
      destroy() {},
    };
    let status = 200, cab = {}, hecho = false;
    const res = {
      headersSent: false,
      writeHead(s, h) { status = s; cab = { ...(h || {}) }; res.headersSent = true; return res; },
      end(c) { if (hecho) return; hecho = true; ok({ status, cabeceras: cab, cuerpo: c ?? '' }); },
    };
    Promise.resolve(servidores[0].fn(req, res)).catch(e => {
      console.error('[servidor]', e);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Error interno del servidor.' }));
    });
  });
}

// El conector de ticketing y el simulador se llaman entre sí por HTTP: esas llamadas no salen del worker.
const fetchNativo = self.fetch.bind(self);
self.fetch = async (entrada, opciones = {}) => {
  const url = typeof entrada === 'string' ? entrada : (entrada.url || String(entrada));
  if (!url.startsWith(INTERNO)) return fetchNativo(entrada, opciones);
  const cuerpo = opciones.body == null ? null : new TextEncoder().encode(String(opciones.body));
  const r = await despachar({ metodo: opciones.method || 'GET', ruta: url.slice(INTERNO.length), cabeceras: opciones.headers, cuerpo });
  return new Response(r.cuerpo, { status: r.status, headers: r.cabeceras });
};

// ---- Respuestas: direcciones que solo existen en el servidor ---------------------------------

const blobs = new Map(); // id de evidencia → dirección blob:

function direccionEvidencia(id, mime) {
  if (blobs.has(id)) return blobs.get(id);
  const datos = vfs.get(`${RAIZ}/data/evidencias/${id}`);
  if (datos === undefined) return null;
  const url = URL.createObjectURL(new Blob([datos], { type: mime || 'application/octet-stream' }));
  blobs.set(id, url);
  return url;
}

/** Las evidencias se sirven como blob: y las rutas públicas reciben el prefijo del sitio. */
function adaptar(v) {
  if (typeof v === 'string') return CARPETAS_PUBLICAS.test(v) ? BASE + v : v;
  if (Array.isArray(v)) return v.map(adaptar);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) o[k] = adaptar(v[k]);
    if (typeof v.url === 'string' && v.url.startsWith('/evidencias/')) o.url = direccionEvidencia(v.url.split('/')[2], v.mime) || v.url;
    return o;
  }
  return v;
}

function adaptarJson(texto) {
  try { return JSON.stringify(adaptar(JSON.parse(texto))); } catch { return texto; }
}

// ---- Tiempo real: el WebSocket de /api/vivo, sin red -----------------------------------------

const descodificador = new TextDecoder();

/** Extrae el texto de una trama WebSocket de las que escribe src/vivo.js; null si no es de texto. */
function textoDeTrama(buf) {
  if ((buf[0] & 0x0f) !== 0x1) return null;
  let n = buf[1] & 0x7f, pos = 2;
  if (n === 126) { n = (buf[2] << 8) | buf[3]; pos = 4; }
  else if (n === 127) { n = Number(new DataView(buf.buffer, buf.byteOffset, buf.byteLength).getBigUint64(2)); pos = 10; }
  return descodificador.decode(buf.subarray(pos, pos + n));
}

const vivos = new Map(); // puerto → Map(id → cerrar)
const ultimoLatido = new Map(); // puerto → instante

function abrirVivo(puerto, id, consulta) {
  const oyentes = {};
  const socket = {
    write(x) {
      if (typeof x === 'string') return; // la cabecera HTTP del saludo WebSocket
      const texto = textoDeTrama(x);
      if (texto !== null) puerto.postMessage({ t: 'vivo', id, datos: adaptarJson(texto) });
    },
    setNoDelay() {},
    on(nombre, fn) { oyentes[nombre] = fn; },
    destroy() {},
  };
  if (!vivos.has(puerto)) vivos.set(puerto, new Map());
  vivos.get(puerto).set(id, () => { if (oyentes.close) oyentes.close(); });
  const alSubir = servidores[0].oyentes.upgrade[0];
  alSubir({ url: '/api/vivo' + consulta, headers: { 'sec-websocket-key': 'navegador' } }, socket);
}

function cerrarVivo(puerto, id) {
  const abiertos = vivos.get(puerto);
  if (!abiertos) return;
  for (const [k, cerrar] of abiertos) {
    if (id !== undefined && k !== id) continue;
    abiertos.delete(k);
    try { cerrar(); } catch { /* ya cerrado */ }
  }
}

// Una pestaña que se cierra de golpe no avisa: si deja de dar señales, se sueltan sus conexiones.
setInterval(() => {
  const limite = Date.now() - 150000;
  for (const [puerto, cuando] of ultimoLatido) {
    if (cuando < limite) { cerrarVivo(puerto); ultimoLatido.delete(puerto); vivos.delete(puerto); }
  }
}, 30000);

// ---- Arranque y mensajes ------------------------------------------------------------------------

async function iniciar() {
  await cargarPersistido(`${RAIZ}/data/`);
  await Promise.all(CONFIG.map(async f => {
    const r = await fetchNativo(new URL(`config/${f}.json`, AQUI));
    if (!r.ok) throw new Error(`No se pudo leer la configuración (${f}).`);
    vfs.set(`${RAIZ}/config/${f}.json`, await r.text());
  }));
  await import('./server.js');
}
const listo = iniciar();
listo.catch(e => console.error('[servidor] no arrancó', e));

async function recibir(puerto, m) {
  if (!m || typeof m !== 'object') return;
  ultimoLatido.set(puerto, Date.now());
  if (m.t === 'latido') return;
  try {
    await listo;
  } catch (e) {
    if (m.t === 'http') {
      puerto.postMessage({ t: 'http', id: m.id, status: 503, cabeceras: { 'Content-Type': 'application/json; charset=utf-8' },
        cuerpo: JSON.stringify({ error: 'El servidor de la demo no pudo arrancar en este navegador: ' + (e && e.message || e) }) });
    }
    return;
  }
  if (m.t === 'http') {
    const r = await despachar(m);
    const tipo = String(r.cabeceras['Content-Type'] || '');
    const cuerpo = tipo.startsWith('application/json') && typeof r.cuerpo === 'string' ? adaptarJson(r.cuerpo) : r.cuerpo;
    puerto.postMessage({ t: 'http', id: m.id, status: r.status, cabeceras: { 'Content-Type': tipo }, cuerpo });
  } else if (m.t === 'vivo-abrir') {
    abrirVivo(puerto, m.id, m.consulta || '');
  } else if (m.t === 'vivo-cerrar') {
    cerrarVivo(puerto, m.id);
  }
}

if ('onconnect' in self) {
  // Worker compartido: una conexión por página.
  self.onconnect = e => { const puerto = e.ports[0]; puerto.onmessage = ev => recibir(puerto, ev.data); };
} else {
  // Navegadores sin workers compartidos: un servidor por página, con los mismos datos guardados.
  self.onmessage = ev => recibir(self, ev.data);
}
