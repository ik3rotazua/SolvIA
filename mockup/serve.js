// Servidor local del mockup en http://localhost:5173 (sin dependencias).
// Uso: node mockup/serve.js
//   /              → el mockup montado al vuelo desde src/ (siempre la última versión)
//   /src/index.html → la versión con ficheros separados, cómoda para depurar
const http = require('http');
const fs = require('fs');
const path = require('path');
const { build } = require('./build.js');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 5173;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
};
const send = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };

http.createServer((req, res) => {
  let rel = decodeURIComponent((req.url || '/').split('?')[0]);
  if (rel === '/' || rel === '/index.html') {
    try { send(res, 200, TYPES['.html'], build()); } catch (e) { send(res, 500, 'text/plain; charset=utf-8', String(e)); }
    return;
  }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) { send(res, 403, 'text/plain; charset=utf-8', 'Prohibido'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { send(res, 404, 'text/plain; charset=utf-8', 'No encontrado'); return; }
    send(res, 200, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', data);
  });
}).listen(PORT, '127.0.0.1', () => console.log('Mockup en http://localhost:' + PORT));
