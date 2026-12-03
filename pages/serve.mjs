import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

function option(name, fallback) {
  const index = process.argv.indexOf('--' + name);
  return index > -1 && process.argv[index + 1] !== undefined ? process.argv[index + 1] : fallback;
}
const SITE_BASE = option('base', '').replace(/\/+$/, '');
const ROOT = path.resolve(option('dir', '_site'));
const PORT = Number(option('port', process.env.PORT || 4700));

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.log': 'text/plain; charset=utf-8',
};

function notFound(response) {
  response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end('No encontrado');
}

http.createServer((request, response) => {
  let urlPath = decodeURIComponent(new URL(request.url, 'http://local').pathname);
  if (SITE_BASE) {
    if (urlPath === '/') { response.writeHead(302, { Location: SITE_BASE + '/' }); response.end(); return; }
    if (urlPath !== SITE_BASE && !urlPath.startsWith(SITE_BASE + '/')) { notFound(response); return; }
    urlPath = urlPath.slice(SITE_BASE.length) || '/';
  }
  let filePath = path.join(ROOT, urlPath);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) { response.writeHead(403); response.end(); return; }
  fs.stat(filePath, (statError, stats) => {
    if (!statError && stats.isDirectory()) {
      if (!urlPath.endsWith('/')) { response.writeHead(301, { Location: SITE_BASE + urlPath + '/' }); response.end(); return; }
      filePath = path.join(filePath, 'index.html');
    }
    fs.readFile(filePath, (readError, content) => {
      if (readError) { notFound(response); return; }
      response.writeHead(200, { 'Content-Type': CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      response.end(content);
    });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Sitio estático en http://localhost:${PORT}${SITE_BASE}/`));
