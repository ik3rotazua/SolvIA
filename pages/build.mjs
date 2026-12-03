import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MVP = path.join(HERE, '..', 'mvp');
const BROWSER = path.join(HERE, 'browser');

function option(name, fallback) {
  const index = process.argv.indexOf('--' + name);
  return index > -1 && process.argv[index + 1] !== undefined ? process.argv[index + 1] : fallback;
}
const SITE_BASE = option('base', '').replace(/\/+$/, '');
const OUTPUT = path.resolve(option('out', '_site'));

const PUBLIC_FOLDERS = 'cliente|tecnico|panel|demo|ticketing|comun|demo-assets';
const TEXT_EXTENSIONS = new Set(['.html', '.js', '.css', '.webmanifest']);
const NODE_MODULES = { http: 'http', https: 'http', fs: 'fs', path: 'path', os: 'os', crypto: 'crypto', url: 'url', events: 'events' };

function prefixAbsolutePaths(text) {
  return text
    .replace(new RegExp(`(["'\`(=])/(${PUBLIC_FOLDERS})/`, 'g'), `$1${SITE_BASE}/$2/`)
    .replace(/href="\/"/g, `href="${SITE_BASE}/"`)
    .replace(/href: '\/'/g, `href: '${SITE_BASE}/'`);
}

function copyScreens(source, target) {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name), to = path.join(target, entry.name);
    if (entry.isDirectory()) { copyScreens(from, to); continue; }
    const extension = path.extname(entry.name).toLowerCase();
    if (!TEXT_EXTENSIONS.has(extension)) { fs.copyFileSync(from, to); continue; }
    let text = prefixAbsolutePaths(fs.readFileSync(from, 'utf8'));
    if (extension === '.html') {
      if (!text.includes('<head>')) throw new Error(`${from}: no <head> to load the bridge from.`);
      text = text.replace('<head>', `<head>\n<script src="${SITE_BASE}/_srv/bridge.js"></script>`);
    }
    fs.writeFileSync(to, text);
  }
}

function copyServerModule(from, to, shimsPath) {
  const text = fs.readFileSync(from, 'utf8').replace(/from 'node:([a-z]+)'/g, (match, name) => {
    if (!NODE_MODULES[name]) throw new Error(`${from}: no browser replacement for node:${name}.`);
    return `from '${shimsPath}/${NODE_MODULES[name]}.js'`;
  });
  if (/['"]node:/.test(text)) throw new Error(`${from}: a Node import was left unreplaced.`);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, text);
}

fs.rmSync(OUTPUT, { recursive: true, force: true });
copyScreens(path.join(MVP, 'public'), OUTPUT);

const SERVER_OUTPUT = path.join(OUTPUT, '_srv');
copyServerModule(path.join(MVP, 'server.js'), path.join(SERVER_OUTPUT, 'server.js'), './shims');
for (const file of fs.readdirSync(path.join(MVP, 'src'))) {
  if (file.endsWith('.js')) copyServerModule(path.join(MVP, 'src', file), path.join(SERVER_OUTPUT, 'src', file), '../shims');
}
fs.cpSync(path.join(MVP, 'config'), path.join(SERVER_OUTPUT, 'config'), { recursive: true });
fs.cpSync(BROWSER, SERVER_OUTPUT, { recursive: true });

console.log(`Sitio generado en ${OUTPUT} (ruta base: ${SITE_BASE || '/'})`);
