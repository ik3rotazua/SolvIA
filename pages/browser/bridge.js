(() => {
  const SERVER_URL = new URL('.', document.currentScript.src);
  const SITE_BASE = SERVER_URL.pathname.replace(/\/_srv\/$/, '');
  const workerUrl = new URL('worker.js', SERVER_URL);
  const reportLoadError = event => console.error('[bridge] the demo server could not be loaded', event.message || event);

  let port;
  if (typeof SharedWorker !== 'undefined') {
    const worker = new SharedWorker(workerUrl, { type: 'module', name: 'solvia-server' });
    worker.onerror = reportLoadError;
    port = worker.port;
  } else {
    port = new Worker(workerUrl, { type: 'module' });
    port.onerror = reportLoadError;
  }

  let nextId = 0;
  const pendingRequests = new Map();
  const liveSockets = new Map();

  port.onmessage = event => {
    const message = event.data;
    if (message.type === 'http') {
      const resolve = pendingRequests.get(message.id);
      pendingRequests.delete(message.id);
      if (resolve) resolve(message);
    } else if (message.type === 'live') {
      const socket = liveSockets.get(message.id);
      if (socket) socket.emit('message', { data: message.data });
    }
  };

  setInterval(() => port.postMessage({ type: 'heartbeat' }), 20000);
  addEventListener('pagehide', () => { for (const id of liveSockets.keys()) port.postMessage({ type: 'live-close', id }); });

  function serverPath(url) {
    if (url.origin !== location.origin) return null;
    let path = url.pathname;
    if (SITE_BASE && path.startsWith(SITE_BASE + '/')) path = path.slice(SITE_BASE.length);
    return /^\/(api|sim)\//.test(path) ? path + url.search : null;
  }

  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, options) => {
    const target = new URL(typeof input === 'string' ? input : (input.url || String(input)), location.href);
    const path = serverPath(target);
    if (path === null) return nativeFetch(input, options);
    const request = new Request(input, options);
    const body = ['GET', 'HEAD'].includes(request.method) ? null : new Uint8Array(await request.arrayBuffer());
    const headers = {};
    request.headers.forEach((value, key) => { headers[key] = value; });
    const id = ++nextId;
    const result = await new Promise(resolve => {
      pendingRequests.set(id, resolve);
      port.postMessage({ type: 'http', id, method: request.method, path, headers, body });
    });
    return new Response(result.body, { status: result.status, headers: result.headers });
  };

  class LiveSocket extends EventTarget {
    constructor(url) {
      super();
      this.url = String(url);
      this.readyState = 0;
      this.id = ++nextId;
      liveSockets.set(this.id, this);
      port.postMessage({ type: 'live-open', id: this.id, query: url.search });
      setTimeout(() => { if (this.readyState === 0) { this.readyState = 1; this.emit('open'); } }, 0);
    }
    emit(type, properties) {
      const event = Object.assign(new Event(type), properties || {});
      const handler = this['on' + type];
      if (typeof handler === 'function') handler.call(this, event);
      this.dispatchEvent(event);
    }
    close() {
      if (this.readyState >= 2) return;
      this.readyState = 3;
      liveSockets.delete(this.id);
      port.postMessage({ type: 'live-close', id: this.id });
      setTimeout(() => this.emit('close'), 0);
    }
  }

  const NativeWebSocket = window.WebSocket;
  window.WebSocket = function (url, protocols) {
    const target = new URL(url, location.href);
    if (target.pathname.endsWith('/api/vivo')) return new LiveSocket(target);
    return protocols === undefined ? new NativeWebSocket(url) : new NativeWebSocket(url, protocols);
  };
})();
