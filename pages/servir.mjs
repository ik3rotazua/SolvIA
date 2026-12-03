// Sirve en local el sitio generado por build.mjs, igual que lo haría GitHub Pages: solo ficheros,
// bajo una ruta base.
//
//   node pages/build.mjs --base /SolvIA && node pages/servir.mjs --base /SolvIA
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

function opcion(nombre, defecto) {
  const i = process.argv.indexOf('--' + nombre);
  return i > -1 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : defecto;
}
const BASE = opcion('base', '').replace(/\/+$/, '');
const RAIZ = path.resolve(opcion('dir', '_site'));
const PUERTO = Number(opcion('port', process.env.PORT || 4700));

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.log': 'text/plain; charset=utf-8' };

http.createServer((req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (BASE && ruta === '/') { res.writeHead(302, { Location: BASE + '/' }); res.end(); return; }
  if (BASE) {
    if (ruta !== BASE && !ruta.startsWith(BASE + '/')) { res.writeHead(404); res.end('No encontrado'); return; }
    ruta = ruta.slice(BASE.length) || '/';
  }
  let abs = path.join(RAIZ, ruta);
  if (abs !== RAIZ && !abs.startsWith(RAIZ + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.stat(abs, (err, st) => {
    if (!err && st.isDirectory()) {
      if (!ruta.endsWith('/')) { res.writeHead(301, { Location: BASE + ruta + '/' }); res.end(); return; }
      abs = path.join(abs, 'index.html');
    }
    fs.readFile(abs, (e, datos) => {
      if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('No encontrado'); return; }
      res.writeHead(200, { 'Content-Type': TIPOS[path.extname(abs).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(datos);
    });
  });
}).listen(PUERTO, '127.0.0.1', () => console.log(`Sitio estático en http://localhost:${PUERTO}${BASE}/`));
