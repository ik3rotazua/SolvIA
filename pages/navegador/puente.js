// Puente entre las pantallas del MVP y el servidor que corre en el navegador (entrada.js).
// Se carga antes que cualquier otro script de la página. Desvía al worker lo que las pantallas
// piden por fetch a /api/ y /sim/, y el WebSocket de /api/vivo. Las pantallas no cambian.
(() => {
  const SRV = new URL('.', document.currentScript.src);                 // …/_srv/
  const BASE = SRV.pathname.replace(/\/_srv\/$/, '');                   // '' o '/<repositorio>'
  const guion = new URL('entrada.js', SRV);

  let puerto;
  if (typeof SharedWorker !== 'undefined') {
    const w = new SharedWorker(guion, { type: 'module', name: 'solvia-servidor' });
    w.onerror = e => console.error('[puente] el servidor de la demo no pudo cargarse', e.message || e);
    puerto = w.port;
  } else {
    puerto = new Worker(guion, { type: 'module' });
    puerto.onerror = e => console.error('[puente] el servidor de la demo no pudo cargarse', e.message || e);
  }

  let siguiente = 0;
  const esperando = new Map(); // id → resolver
  const vivos = new Map();     // id → conexión simulada

  puerto.onmessage = ev => {
    const m = ev.data;
    if (m.t === 'http') {
      const ok = esperando.get(m.id);
      esperando.delete(m.id);
      if (ok) ok(m);
    } else if (m.t === 'vivo') {
      const c = vivos.get(m.id);
      if (c) c._emitir('message', { data: m.datos });
    }
  };

  setInterval(() => puerto.postMessage({ t: 'latido' }), 20000);
  addEventListener('pagehide', () => { for (const id of vivos.keys()) puerto.postMessage({ t: 'vivo-cerrar', id }); });

  // ---- fetch ----

  function rutaDelServidor(url) {
    if (url.origin !== location.origin) return null;
    let p = url.pathname;
    if (BASE && p.startsWith(BASE + '/')) p = p.slice(BASE.length);
    return /^\/(api|sim)\//.test(p) ? p + url.search : null;
  }

  const fetchNativo = window.fetch.bind(window);
  window.fetch = async (entrada, opciones) => {
    let ruta = null;
    try { ruta = rutaDelServidor(new URL(typeof entrada === 'string' ? entrada : (entrada.url || String(entrada)), location.href)); } catch { /* no es para el servidor */ }
    if (ruta === null) return fetchNativo(entrada, opciones);
    const pet = new Request(entrada, opciones);
    const cuerpo = ['GET', 'HEAD'].includes(pet.method) ? null : new Uint8Array(await pet.arrayBuffer());
    const cabeceras = {};
    pet.headers.forEach((v, k) => { cabeceras[k] = v; });
    const id = ++siguiente;
    const r = await new Promise(ok => {
      esperando.set(id, ok);
      puerto.postMessage({ t: 'http', id, metodo: pet.method, ruta, cabeceras, cuerpo });
    });
    return new Response(r.cuerpo, { status: r.status, headers: r.cabeceras });
  };

  // ---- WebSocket de /api/vivo ----

  class Vivo extends EventTarget {
    constructor(url) {
      super();
      this.url = String(url);
      this.readyState = 0;
      this._id = ++siguiente;
      vivos.set(this._id, this);
      puerto.postMessage({ t: 'vivo-abrir', id: this._id, consulta: url.search });
      setTimeout(() => { if (this.readyState === 0) { this.readyState = 1; this._emitir('open'); } }, 0);
    }
    _emitir(tipo, extra) {
      const ev = Object.assign(new Event(tipo), extra || {});
      const fn = this['on' + tipo];
      if (typeof fn === 'function') fn.call(this, ev);
      this.dispatchEvent(ev);
    }
    send() {}
    close() {
      if (this.readyState >= 2) return;
      this.readyState = 3;
      vivos.delete(this._id);
      puerto.postMessage({ t: 'vivo-cerrar', id: this._id });
      setTimeout(() => this._emitir('close'), 0);
    }
  }

  const WebSocketNativo = window.WebSocket;
  function WebSocketPuente(url, protocolos) {
    const u = new URL(url, location.href);
    if (u.pathname.endsWith('/api/vivo')) return new Vivo(u);
    return protocolos === undefined ? new WebSocketNativo(url) : new WebSocketNativo(url, protocolos);
  }
  Object.assign(WebSocketPuente, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
  WebSocketPuente.prototype = WebSocketNativo.prototype;
  window.WebSocket = WebSocketPuente;
})();
