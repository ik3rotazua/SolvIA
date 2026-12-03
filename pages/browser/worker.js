import './shims/globals.js';
import { files, loadPersisted } from './shims/fs.js';
import { servers } from './shims/http.js';

const HERE = new URL('.', import.meta.url);
const SERVER_ROOT = decodeURIComponent(HERE.pathname).replace(/\/$/, '');
const SITE_BASE = SERVER_ROOT.replace(/\/_srv$/, '');
const LOOPBACK_ORIGIN = 'http://127.0.0.1:4600';
const CONFIG_FILES = ['organizacion', 'catalogo', 'clientes', 'reglas', 'kb'];
const PUBLIC_PATH = /^\/(cliente|tecnico|panel|demo|ticketing|comun|demo-assets)\//;
const EVIDENCE_PATH = '/evidencias/';
const STALE_PORT_MS = 150000;

const lowerCaseKeys = headers => Object.fromEntries(Object.entries(headers || {}).map(([key, value]) => [key.toLowerCase(), String(value)]));

function dispatch({ method, path, headers, body }) {
  return new Promise(resolve => {
    const listeners = {};
    let bodyDelivered = false;
    const request = {
      method, url: path, headers: lowerCaseKeys(headers),
      on(name, listener) {
        listeners[name] = listener;
        if (name === 'end' && !bodyDelivered) {
          bodyDelivered = true;
          queueMicrotask(() => {
            if (body && body.length && listeners.data) listeners.data(Buffer.from(body));
            listeners.end();
          });
        }
        return request;
      },
      destroy() {},
    };
    let status = 200, responseHeaders = {}, finished = false;
    const response = {
      headersSent: false,
      writeHead(code, values) { status = code; responseHeaders = { ...(values || {}) }; response.headersSent = true; return response; },
      end(content) { if (finished) return; finished = true; resolve({ status, headers: responseHeaders, body: content ?? '' }); },
    };
    Promise.resolve(servers[0].handler(request, response)).catch(error => {
      console.error('[server]', error);
      response.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify({ error: 'Error interno del servidor.' }));
    });
  });
}

const nativeFetch = self.fetch.bind(self);
self.fetch = async (input, options = {}) => {
  const url = typeof input === 'string' ? input : (input.url || String(input));
  if (!url.startsWith(LOOPBACK_ORIGIN)) return nativeFetch(input, options);
  const body = options.body == null ? null : new TextEncoder().encode(String(options.body));
  const result = await dispatch({ method: options.method || 'GET', path: url.slice(LOOPBACK_ORIGIN.length), headers: options.headers, body });
  return new Response(result.body, { status: result.status, headers: result.headers });
};

const evidenceUrls = new Map();

function evidenceUrl(id, mime) {
  if (evidenceUrls.has(id)) return evidenceUrls.get(id);
  const content = files.get(`${SERVER_ROOT}/data/evidencias/${id}`);
  if (content === undefined) return null;
  const url = URL.createObjectURL(new Blob([content], { type: mime || 'application/octet-stream' }));
  evidenceUrls.set(id, url);
  return url;
}

function rewriteUrls(value) {
  if (typeof value === 'string') return PUBLIC_PATH.test(value) ? SITE_BASE + value : value;
  if (Array.isArray(value)) return value.map(rewriteUrls);
  if (value && typeof value === 'object') {
    const copy = {};
    for (const key of Object.keys(value)) copy[key] = rewriteUrls(value[key]);
    if (typeof value.url === 'string' && value.url.startsWith(EVIDENCE_PATH)) {
      copy.url = evidenceUrl(value.url.split('/')[2], value.mime) || value.url;
    }
    return copy;
  }
  return value;
}

function rewriteJson(text) {
  try { return JSON.stringify(rewriteUrls(JSON.parse(text))); } catch { return text; }
}

const decoder = new TextDecoder();

function textFromWebSocketFrame(frame) {
  if ((frame[0] & 0x0f) !== 0x1) return null;
  let length = frame[1] & 0x7f, offset = 2;
  if (length === 126) { length = (frame[2] << 8) | frame[3]; offset = 4; }
  else if (length === 127) { length = Number(new DataView(frame.buffer, frame.byteOffset, frame.byteLength).getBigUint64(2)); offset = 10; }
  return decoder.decode(frame.subarray(offset, offset + length));
}

const liveConnections = new Map();
const lastSeen = new Map();

function openLive(port, id, query) {
  const listeners = {};
  const socket = {
    write(chunk) {
      if (typeof chunk === 'string') return;
      const text = textFromWebSocketFrame(chunk);
      if (text !== null) port.postMessage({ type: 'live', id, data: rewriteJson(text) });
    },
    setNoDelay() {},
    on(name, listener) { listeners[name] = listener; },
    destroy() {},
  };
  if (!liveConnections.has(port)) liveConnections.set(port, new Map());
  liveConnections.get(port).set(id, () => { if (listeners.close) listeners.close(); });
  const onUpgrade = servers[0].listeners.upgrade[0];
  onUpgrade({ url: '/api/vivo' + query, headers: { 'sec-websocket-key': 'browser' } }, socket);
}

function closeLive(port, id) {
  const connections = liveConnections.get(port);
  if (!connections) return;
  for (const [connectionId, close] of connections) {
    if (id !== undefined && connectionId !== id) continue;
    connections.delete(connectionId);
    close();
  }
}

setInterval(() => {
  const limit = Date.now() - STALE_PORT_MS;
  for (const [port, seenAt] of lastSeen) {
    if (seenAt < limit) { closeLive(port); lastSeen.delete(port); liveConnections.delete(port); }
  }
}, 30000);

async function start() {
  await loadPersisted(`${SERVER_ROOT}/data/`);
  await Promise.all(CONFIG_FILES.map(async name => {
    const response = await nativeFetch(new URL(`config/${name}.json`, HERE));
    if (!response.ok) throw new Error(`No se pudo leer la configuración (${name}).`);
    files.set(`${SERVER_ROOT}/config/${name}.json`, await response.text());
  }));
  await import('./server.js');
}
const ready = start();
ready.catch(error => console.error('[server] failed to start', error));

async function receive(port, message) {
  if (!message || typeof message !== 'object') return;
  lastSeen.set(port, Date.now());
  if (message.type === 'heartbeat') return;
  try {
    await ready;
  } catch (error) {
    if (message.type === 'http') {
      port.postMessage({
        type: 'http', id: message.id, status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ error: 'El servidor de la demo no pudo arrancar en este navegador: ' + (error && error.message || error) }),
      });
    }
    return;
  }
  if (message.type === 'http') {
    const result = await dispatch(message);
    const contentType = String(result.headers['Content-Type'] || '');
    const body = contentType.startsWith('application/json') && typeof result.body === 'string' ? rewriteJson(result.body) : result.body;
    port.postMessage({ type: 'http', id: message.id, status: result.status, headers: { 'Content-Type': contentType }, body });
  } else if (message.type === 'live-open') {
    openLive(port, message.id, message.query || '');
  } else if (message.type === 'live-close') {
    closeLive(port, message.id);
  }
}

if ('onconnect' in self) {
  self.onconnect = event => { const port = event.ports[0]; port.onmessage = messageEvent => receive(port, messageEvent.data); };
} else {
  self.onmessage = messageEvent => receive(self, messageEvent.data);
}
