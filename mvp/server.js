// Integra Asiste · servidor.
// Sin dependencias: basta con `node server.js` (Node 20 o superior).
//   node server.js          → solo este equipo (http://localhost:4600)
//   node server.js --lan    → también accesible desde otros dispositivos de la red
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { RAIZ, DIR_EVIDENCIAS, cfg, db, bus, cargarConfig, iniciarDb, reiniciarDb, guardar, guardarYa } from './src/datos.js';
import { prepararInteligencia, buscarKb, clasificarTexto, proponerDestino } from './src/inteligencia.js';
import * as caso from './src/dominio.js';
import { ErrorApi } from './src/dominio.js';
import * as video from './src/video.js';
import { aceptarVivo, difundir, numeroConexiones } from './src/vivo.js';
import { conexion, encolar, procesarCola, estadoIntegracion, fijarCaida, SECRETO_WEBHOOK, HERRAMIENTAS } from './src/ticketing.js';
import { apiItsm, webhook } from './src/simulador-itsm.js';
import { panel, reglasConUso, crearRegla, editarRegla } from './src/panel.js';
import { semilla } from './src/semilla.js';

const PUERTO = Number(process.env.PORT || process.env.PUERTO || 4600);
const LAN = process.argv.includes('--lan');
const PUBLICO = path.join(RAIZ, 'public');
const MAX_JSON = 2 * 1024 * 1024;
const MAX_ARCHIVO = 25 * 1024 * 1024;

// ---- Arranque de datos ---------------------------------------------------------------------

cargarConfig();
prepararInteligencia();
const origenDb = iniciarDb(semilla);
conexion.base = `http://127.0.0.1:${PUERTO}/sim/itsm`;
webhook.url = `http://127.0.0.1:${PUERTO}/api/integracion/webhook`;
video.prepararVideo(caso.buscarTicket);

// ---- Cableado de eventos internos -----------------------------------------------------------

bus.on('sync', trabajo => encolar(trabajo));
bus.on('ticket-externo', t => caso.anotarSincronizacion(t));
bus.on('ticket', t => {
  difundir(c => {
    if (c.rol === 'agente') return { t: 'ticket', ticket: caso.vistaAgente(t) };
    if (c.rol === 'cliente' && c.id === t.contactoId) return { t: 'ticket', ticket: caso.vistaPublica(t) };
    return null;
  });
});
for (const senal of ['integracion', 'itsm', 'reglas']) {
  let pendiente = null;
  bus.on(senal, () => {
    if (pendiente) return;
    pendiente = setTimeout(() => { pendiente = null; difundir(c => (c.rol === 'agente' ? { t: senal } : null)); }, 120);
  });
}

// ---- Utilidades HTTP -------------------------------------------------------------------------

function json(res, status, datos) {
  const cuerpo = JSON.stringify(datos ?? null);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(cuerpo);
}

function leerCuerpo(req, limite) {
  return new Promise((ok, ko) => {
    const trozos = [];
    let n = 0;
    req.on('data', c => {
      n += c.length;
      if (n > limite) { ko(new ErrorApi(413, 'El archivo supera el tamaño máximo (25 MB).')); req.destroy(); return; }
      trozos.push(c);
    });
    req.on('end', () => ok(Buffer.concat(trozos)));
    req.on('error', ko);
  });
}

const rutas = [];
function ruta(metodo, patron, fn, opciones = {}) {
  rutas.push({ metodo, re: new RegExp('^' + patron.replace(/:([a-z]+)/gi, '(?<$1>[^/]+)') + '$'), fn, ...opciones });
}

const vista = (actor, t) => (actor.rol === 'cliente' ? caso.vistaPublica(t) : caso.vistaAgente(t));

function ticketDe(c, actor) {
  const t = caso.buscarTicket(c.p.id);
  if (!caso.puedeVer(actor, t)) throw new ErrorApi(403, 'No tienes acceso a este caso.');
  return t;
}

// ---- API: arranque -----------------------------------------------------------------------------

ruta('GET', '/api/salud', () => ({ ok: true, casos: db.tickets.length, conexiones: numeroConexiones() }));

ruta('GET', '/api/arranque', () => ({
  marca: cfg.org.marca,
  video: cfg.org.video,
  vistaCliente: cfg.org.vistaCliente || {},
  herramientas: Object.values(HERRAMIENTAS).map(h => ({ id: h.id, nombre: h.nombre })),
  departamentos: cfg.org.departamentos,
  equipos: cfg.org.equipos,
  agentes: cfg.org.agentes,
  clientes: cfg.clientes,
  catalogo: {
    ...cfg.catalogo,
    servicios: cfg.catalogo.servicios.map(({ palabras, ...s }) => s),
    tipos: cfg.catalogo.tipos.map(({ palabras, ...t }) => t),
  },
}));

// ---- API: casos --------------------------------------------------------------------------------

ruta('GET', '/api/tickets', c => {
  const a = c.actor();
  if (a.rol === 'cliente') return db.tickets.filter(t => t.contactoId === a.id).map(caso.vistaPublica);
  return db.tickets.map(caso.vistaAgente);
});

ruta('POST', '/api/tickets', c => {
  const a = c.actor();
  return vista(a, caso.crearTicket(a, c.cuerpo));
});

ruta('GET', '/api/tickets/:id', c => {
  const a = c.actor();
  return vista(a, ticketDe(c, a));
});

ruta('POST', '/api/tickets/:id/mensajes', c => {
  const a = c.actor(), t = ticketDe(c, a);
  caso.agregarMensaje(t, a, c.cuerpo.texto);
  return vista(a, t);
});

ruta('POST', '/api/tickets/:id/notas', c => {
  const a = c.actor(), t = ticketDe(c, a);
  caso.agregarNota(t, a, c.cuerpo.texto);
  return vista(a, t);
});

const MIME_SEGUROS = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml', 'application/pdf', 'text/plain',
  'video/mp4', 'video/webm', 'audio/mpeg', 'audio/ogg', 'audio/webm']);
const MIME_POR_EXT = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf', '.txt': 'text/plain', '.log': 'text/plain', '.csv': 'text/plain', '.mp4': 'video/mp4', '.webm': 'video/webm' };

function limpiarNombre(cabecera) {
  let n = 'archivo';
  try { n = decodeURIComponent(String(cabecera || 'archivo')); } catch { /* se queda el nombre por defecto */ }
  n = n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '').trim().slice(-120);
  return n || 'archivo';
}

function tipoSeguro(cabecera, nombre) {
  const declarado = String(cabecera || '').split(';')[0].trim().toLowerCase();
  if (MIME_SEGUROS.has(declarado)) return declarado;
  return MIME_POR_EXT[path.extname(nombre).toLowerCase()] || 'application/octet-stream';
}

ruta('POST', '/api/tickets/:id/evidencias', c => {
  const a = c.actor(), t = ticketDe(c, a);
  if (!c.crudo.length) throw new ErrorApi(400, 'El archivo está vacío.');
  const nombre = limpiarNombre(c.req.headers['x-ia-nombre']);
  const id = crypto.randomBytes(8).toString('hex');
  fs.writeFileSync(path.join(DIR_EVIDENCIAS, id), c.crudo);
  const evidencia = caso.agregarEvidencia(t, a, {
    id, nombre, mime: tipoSeguro(c.req.headers['content-type'], nombre), tamano: c.crudo.length,
    url: `/evidencias/${id}/${encodeURIComponent(nombre)}`,
    nota: c.q.get('nota') || '', publico: c.q.get('publico') === '1', origen: c.q.get('origen') || 'archivo',
  });
  return { evidencia, ticket: vista(a, t) };
}, { crudo: true });

ruta('POST', '/api/tickets/:id/tomar', c => { const a = c.actor(); return vista(a, caso.tomar(ticketDe(c, a), a)); });
ruta('POST', '/api/tickets/:id/espera', c => { const a = c.actor(); return vista(a, caso.esperarCliente(ticketDe(c, a), a, !!c.cuerpo.activa)); });
ruta('POST', '/api/tickets/:id/clasificar', c => { const a = c.actor(); return vista(a, caso.clasificar(ticketDe(c, a), a, c.cuerpo)); });
ruta('POST', '/api/tickets/:id/kb', c => { const a = c.actor(); return vista(a, caso.revisarKb(ticketDe(c, a), a, c.cuerpo.articuloId, c.cuerpo.veredicto)); });
ruta('POST', '/api/tickets/:id/escalar', c => { const a = c.actor(); return vista(a, caso.escalar(ticketDe(c, a), a, c.cuerpo)); });
ruta('POST', '/api/tickets/:id/resolver', c => { const a = c.actor(); return vista(a, caso.resolver(ticketDe(c, a), a, c.cuerpo)); });
ruta('POST', '/api/tickets/:id/confirmar', c => { const a = c.actor(); return vista(a, caso.confirmar(ticketDe(c, a), a, c.cuerpo)); });
ruta('POST', '/api/tickets/:id/reabrir', c => { const a = c.actor(); return vista(a, caso.reabrir(ticketDe(c, a), a, c.cuerpo)); });

ruta('GET', '/api/tickets/:id/propuesta', c => {
  const a = c.actor();
  if (a.rol !== 'agente') throw new ErrorApi(403, 'Solo para técnicos.');
  return caso.propuesta(ticketDe(c, a), { servicio: c.q.get('servicio'), tipo: c.q.get('tipo') });
});

ruta('POST', '/api/tickets/:id/video/:accion', c => {
  const a = c.actor(), t = ticketDe(c, a), b = c.cuerpo;
  switch (c.p.accion) {
    case 'llamar': return video.llamar(t, a, b.peer);
    case 'responder': return video.responder(t, a, b.peer, !!b.aceptar);
    case 'senal': return video.senal(t, b.peer, b.datos);
    case 'colgar': return video.colgar(t, a, b.peer);
    default: throw new ErrorApi(404, 'Acción de vídeo desconocida.');
  }
});

// ---- API: base de conocimiento y clasificador --------------------------------------------------

ruta('GET', '/api/kb', c => {
  const a = c.actor();
  const audiencia = a.rol === 'cliente' ? 'cliente' : (c.q.get('audiencia') || 'todas');
  const texto = c.q.get('q') || '';
  const servicio = c.q.get('servicio');
  if (!texto.trim() && !servicio) {
    const populares = cfg.kb.filter(k => audiencia !== 'cliente' || k.audiencia === 'cliente')
      .sort((x, y) => (y.usos || 0) - (x.usos || 0))
      .map(k => ({ id: k.id, titulo: k.titulo, resumen: k.resumen, audiencia: k.audiencia, fuente: k.fuente || '', usos: k.usos || 0, puntos: 0, coincide: [] }));
    return { articulos: populares.slice(0, Number(c.q.get('max')) || 30) };
  }
  return { articulos: buscarKb({ texto, servicio, tipo: c.q.get('tipo'), audiencia, max: Number(c.q.get('max')) || 4 }) };
});

ruta('GET', '/api/kb/:id', c => {
  const a = c.actor();
  const art = cfg.idx.kb.get(c.p.id);
  if (!art || (a.rol === 'cliente' && art.audiencia !== 'cliente')) throw new ErrorApi(404, 'No existe ese artículo.');
  return art;
});

ruta('POST', '/api/kb/:id/voto', c => {
  const a = c.actor();
  const art = cfg.idx.kb.get(c.p.id);
  if (!art) throw new ErrorApi(404, 'No existe ese artículo.');
  const v = db.kbVotos[art.id] || (db.kbVotos[art.id] = { si: 0, no: 0 });
  if (c.cuerpo.util) v.si++; else v.no++;
  // Si el artículo le sirvió mientras abría un caso, es un caso que no ha hecho falta abrir.
  if (c.cuerpo.util && c.cuerpo.contexto === 'alta' && a.rol === 'cliente') {
    db.autoservicio.push({ cuando: new Date().toISOString(), contactoId: a.id, articuloId: art.id, texto: String(c.cuerpo.texto || '').slice(0, 300) });
    bus.emit('reglas'); // refresca el panel
  }
  guardar();
  return { ok: true };
});

ruta('POST', '/api/clasificar', c => {
  c.actor();
  return clasificarTexto(String(c.cuerpo.texto || ''));
});

// ---- API: canales conectados (WhatsApp y correo entran por webhook) ---------------------------

const soloDigitos = s => String(s || '').replace(/\D/g, '').replace(/^34/, '');

function contactoPor(campo, valor) {
  for (const k of cfg.idx.contacto.values()) {
    if (campo === 'telefono' && soloDigitos(k.telefono) === soloDigitos(valor)) return k;
    if (campo === 'email' && k.email.toLowerCase() === String(valor || '').trim().toLowerCase()) return k;
  }
  return null;
}

function entradaPorCanal(canal, contacto, { asunto = '', texto = '', impacto, urgencia, nuevo = false }) {
  if (!contacto) throw new ErrorApi(404, 'Remitente no reconocido: no pertenece a ningún cliente.');
  const actor = caso.actorDe({ rol: 'cliente', id: contacto.id });
  // Lo que continúa una conversación se añade al caso abierto: sigue siendo un único ticket.
  //  · correo: si el asunto cita el caso (CAS-…) o es una respuesta al mismo asunto;
  //  · WhatsApp: si ya hay un caso abierto por ese canal.
  const referencia = /CAS-\d+/.exec(asunto)?.[0];
  const limpio = s => String(s).replace(/^\s*((re|rv|fw|fwd)\s*:\s*)+/i, '').trim().toLowerCase();
  const abierto = nuevo ? null : db.tickets.find(t => t.contactoId === contacto.id && !['resuelto', 'cerrado'].includes(t.estado) && (
    referencia ? t.id === referencia
      : canal === 'email' ? t.canal === 'email' && asunto && limpio(asunto) === limpio(t.asunto) && limpio(asunto) !== asunto.trim().toLowerCase()
        : t.canal === canal));
  if (abierto) {
    caso.agregarMensaje(abierto, actor, texto || asunto);
    return { ticketId: abierto.id, nuevo: false };
  }
  const t = caso.crearTicket(actor, { canal, asunto, descripcion: texto, impacto, urgencia });
  return { ticketId: t.id, nuevo: true };
}

ruta('POST', '/api/canales/whatsapp', c => entradaPorCanal('whatsapp', contactoPor('telefono', c.cuerpo.telefono), c.cuerpo));
ruta('POST', '/api/canales/email', c => entradaPorCanal('email', contactoPor('email', c.cuerpo.de), { ...c.cuerpo, texto: c.cuerpo.cuerpo || c.cuerpo.texto }));

// ---- API: reglas, panel e integración -----------------------------------------------------------

ruta('GET', '/api/reglas', () => ({ reglas: reglasConUso() }));
ruta('POST', '/api/reglas', c => crearRegla(c.cuerpo, c.actor().nombre));
ruta('PATCH', '/api/reglas/:id', c => { c.actor(); return editarRegla(c.p.id, c.cuerpo); });

ruta('POST', '/api/reglas/simular', c => {
  const b = c.cuerpo;
  const equipo = cfg.idx.equipo.get(b.equipo) || cfg.idx.equipo.get('cau');
  const cliente = cfg.idx.cliente.get(b.cliente) || null;
  const pista = clasificarTexto(String(b.texto || ''));
  const servicio = cfg.idx.servicio.has(b.servicio) ? b.servicio : (pista.servicio || 'puesto');
  const tipo = cfg.idx.tipo.has(b.tipo) ? b.tipo : (pista.tipo || 'averia');
  const prioridad = caso.calcularPrioridad(b.impacto || 'usuario', b.urgencia || 'media', tipo, cliente?.contrato);
  return {
    clasificacion: { servicio, tipo, prioridad, deducida: { servicio: !cfg.idx.servicio.has(b.servicio), tipo: !cfg.idx.tipo.has(b.tipo) }, pistas: pista.pistas },
    ...proponerDestino({
      nivel: equipo.nivel, equipo: equipo.id, servicio, tipo, prioridad, cliente: cliente?.id || null, contrato: cliente?.contrato || null,
      texto: String(b.texto || ''), probados: cfg.idx.kb.has(b.probado) ? [b.probado] : [],
    }),
    kb: buscarKb({ texto: String(b.texto || ''), servicio, tipo, max: 3 }),
  };
});

ruta('GET', '/api/panel', () => panel());

ruta('GET', '/api/integracion', () => estadoIntegracion());
ruta('POST', '/api/integracion/caida', c => { c.actor(); fijarCaida(!!c.cuerpo.activa); return estadoIntegracion(); });
ruta('POST', '/api/integracion/webhook', c => {
  if (c.req.headers['x-webhook-secreto'] !== SECRETO_WEBHOOK) throw new ErrorApi(401, 'Firma del webhook no válida.');
  const t = db.tickets.find(x => x.externo?.id === c.cuerpo.number && (!c.cuerpo.tool || x.externo.herramienta === c.cuerpo.tool));
  if (!t) throw new ErrorApi(404, 'Ningún caso corresponde a ese ticket.');
  if (c.cuerpo.evento === 'work_note.added') {
    caso.agregarNota(t, { rol: 'sistema', id: 'ticketing', nombre: `${c.cuerpo.author || 'Operador'} (desde ${t.externo.nombreHerramienta || 'ticketing'})` }, c.cuerpo.text, { desdeTicketing: true });
  }
  return { ok: true, ticketId: t.id };
});

ruta('POST', '/api/demo/reiniciar', () => {
  video.vaciarSalas();
  reiniciarDb(semilla);
  difundir(() => ({ t: 'reinicio' }));
  return { ok: true, casos: db.tickets.length };
});

// ---- Ficheros estáticos y evidencias ---------------------------------------------------------

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.log': 'text/plain; charset=utf-8' };

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; " +
  "connect-src 'self' ws: wss:; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";

function enviarFichero(res, abs, cabeceras) {
  fs.stat(abs, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('No encontrado'); return; }
    res.writeHead(200, { 'Content-Length': st.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', ...cabeceras });
    fs.createReadStream(abs).pipe(res);
  });
}

function servirEvidencia(res, id) {
  if (!/^[a-f0-9]{16}$/.test(id)) { res.writeHead(404); res.end(); return; }
  let meta = null;
  for (const t of db.tickets) { meta = t.evidencias.find(e => e.id === id); if (meta) break; }
  if (!meta) { res.writeHead(404); res.end(); return; }
  const enLinea = MIME_SEGUROS.has(meta.mime);
  enviarFichero(res, path.join(DIR_EVIDENCIAS, id), {
    'Content-Type': meta.mime + (meta.mime.startsWith('text/') ? '; charset=utf-8' : ''),
    'Content-Disposition': `${enLinea ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(meta.nombre)}`,
    // Un adjunto nunca puede ejecutar nada, aunque sea un SVG o un HTML disfrazado.
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });
}

function servirEstatico(res, rutaUrl) {
  let rel = rutaUrl;
  if (rel.endsWith('/')) rel += 'index.html';
  const abs = path.join(PUBLICO, rel);
  if (abs !== PUBLICO && !abs.startsWith(PUBLICO + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.stat(abs, (err, st) => {
    if (!err && st.isDirectory()) { res.writeHead(302, { Location: rutaUrl + '/' }); res.end(); return; }
    const ext = path.extname(abs).toLowerCase();
    const cab = { 'Content-Type': TIPOS[ext] || 'application/octet-stream' };
    if (ext === '.html') {
      cab['Content-Security-Policy'] = CSP;
      cab['Permissions-Policy'] = 'camera=(self), microphone=(self), display-capture=(self)';
      cab['Referrer-Policy'] = 'no-referrer';
    }
    enviarFichero(res, abs, cab);
  });
}

// ---- Entrada de peticiones ---------------------------------------------------------------------

async function atender(req, res) {
  let rutaUrl, url;
  try {
    url = new URL(req.url, 'http://local');
    rutaUrl = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400); res.end(); return;
  }
  try {
    // Simulador de ticketing: una dirección por herramienta → /sim/itsm/<herramienta>/api/v1/…
    const sim = /^\/sim\/itsm\/([a-z]+)\/api\/v1\/(.*)$/.exec(rutaUrl);
    if (sim) {
      const cuerpo = ['POST', 'PATCH'].includes(req.method) ? JSON.parse((await leerCuerpo(req, MAX_JSON)).toString('utf8') || '{}') : null;
      const r = await apiItsm({ metodo: req.method, tool: sim[1], partes: sim[2].split('/').filter(Boolean), cuerpo, cabeceras: req.headers });
      json(res, r.status, r.datos);
      return;
    }
    if (rutaUrl.startsWith('/api/')) {
      for (const r of rutas) {
        if (r.metodo !== req.method) continue;
        const m = r.re.exec(rutaUrl);
        if (!m) continue;
        const c = { req, res, url, q: url.searchParams, p: m.groups || {}, cuerpo: {}, crudo: null,
          actor: () => caso.actorDe({ rol: req.headers['x-ia-rol'], id: req.headers['x-ia-id'] }) };
        if (r.crudo) {
          c.crudo = await leerCuerpo(req, MAX_ARCHIVO);
        } else if (req.method !== 'GET') {
          const txt = (await leerCuerpo(req, MAX_JSON)).toString('utf8');
          if (txt) {
            try { c.cuerpo = JSON.parse(txt) || {}; } catch { throw new ErrorApi(400, 'El cuerpo de la petición no es JSON válido.'); }
          }
        }
        json(res, 200, await r.fn(c));
        return;
      }
      json(res, 404, { error: 'Ruta desconocida.' });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    const ev = /^\/evidencias\/([^/]+)\//.exec(rutaUrl);
    if (ev) { servirEvidencia(res, ev[1]); return; }
    servirEstatico(res, rutaUrl);
  } catch (e) {
    if (e instanceof ErrorApi) { json(res, e.status, { error: e.message, ...(e.extra || {}) }); return; }
    if (e instanceof SyntaxError) { json(res, 400, { error: 'JSON no válido.' }); return; }
    console.error('[error]', req.method, rutaUrl, e);
    if (!res.headersSent) json(res, 500, { error: 'Error interno del servidor.' });
  }
}

// ---- Escucha -------------------------------------------------------------------------------------

function escuchar(servidor, puerto, host) {
  return new Promise(ok => {
    servidor.on('upgrade', (req, socket) => aceptarVivo(req, socket));
    servidor.once('error', e => ok(e));
    servidor.listen(puerto, host, () => ok(null));
  });
}

function ipsLocales() {
  return Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
}

const HOST_LAN = process.env.IA_HOST || '0.0.0.0';
const hosts = LAN ? [HOST_LAN] : ['127.0.0.1', '::1'];
const fallos = await Promise.all(hosts.map(h => escuchar(http.createServer(atender), PUERTO, h)));
if (fallos[0]) {
  console.error(fallos[0].code === 'EADDRINUSE'
    ? `\nEl puerto ${PUERTO} ya está en uso. Cierra la otra copia o arranca con otro puerto:  PORT=4700 node server.js\n`
    : `\nNo se pudo abrir el puerto ${PUERTO}: ${fallos[0].message}\n`);
  process.exit(1);
}

console.log(`\n  Integra Asiste en marcha  ·  ${db.tickets.length} casos (base de datos ${origenDb})\n`);
console.log(`  Centro de demo     http://localhost:${PUERTO}/`);
console.log(`  App del cliente    http://localhost:${PUERTO}/cliente/`);
console.log(`  Consola técnica    http://localhost:${PUERTO}/tecnico/`);
console.log(`  Panel              http://localhost:${PUERTO}/panel/`);
console.log(`  Ticketing simulado http://localhost:${PUERTO}/ticketing/`);

if (LAN) {
  for (const ip of ipsLocales()) console.log(`\n  En la red local    http://${ip}:${PUERTO}/`);
  // La cámara de un móvil solo funciona por HTTPS. Si hay certificado en certs/, se sirve también por HTTPS.
  const clave = path.join(RAIZ, 'certs', 'clave.pem'), cert = path.join(RAIZ, 'certs', 'cert.pem');
  if (fs.existsSync(clave) && fs.existsSync(cert)) {
    const seguro = https.createServer({ key: fs.readFileSync(clave), cert: fs.readFileSync(cert) }, atender);
    const fallo = await escuchar(seguro, PUERTO + 43, HOST_LAN);
    if (!fallo) for (const ip of ipsLocales()) console.log(`  Con cámara (HTTPS) https://${ip}:${PUERTO + 43}/cliente/`);
  } else {
    console.log('  (Para usar la cámara desde un móvil hace falta HTTPS: ver README, «Demo con un móvil».)');
  }
}
console.log('');

procesarCola();

function salir() {
  try { guardarYa(); } catch { /* sin datos que guardar */ }
  process.exit(0);
}
process.on('SIGINT', salir);
process.on('SIGTERM', salir);
