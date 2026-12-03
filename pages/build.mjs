// Genera una versión del MVP que funciona sin servidor, para GitHub Pages.
//
//   node pages/build.mjs [--base /SolvIA] [--out _site]
//
// No modifica mvp/. Copia las pantallas (mvp/public), les antepone la ruta base del sitio y les
// inyecta puente.js; copia el servidor (mvp/server.js, mvp/src, mvp/config) a _srv/ cambiando los
// módulos de Node por los de pages/navegador/shims, para que corra dentro del navegador.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const MVP = path.join(AQUI, '..', 'mvp');
const NAVEGADOR = path.join(AQUI, 'navegador');

function opcion(nombre, defecto) {
  const i = process.argv.indexOf('--' + nombre);
  return i > -1 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : defecto;
}
const BASE = opcion('base', '').replace(/\/+$/, '');
const SALIDA = path.resolve(opcion('out', '_site'));

const CARPETAS = 'cliente|tecnico|panel|demo|ticketing|comun|demo-assets';
const CON_TEXTO = new Set(['.html', '.js', '.css', '.webmanifest']);

/** Antepone la ruta base a las direcciones absolutas de las pantallas. */
function conBase(texto) {
  return texto
    .replace(new RegExp(`(["'\`(=])/(${CARPETAS})/`, 'g'), `$1${BASE}/$2/`)
    .replace(/href="\/"/g, `href="${BASE}/"`)
    .replace(/href: '\/'/g, `href: '${BASE}/'`);
}

function copiarPantallas(origen, destino) {
  fs.mkdirSync(destino, { recursive: true });
  for (const e of fs.readdirSync(origen, { withFileTypes: true })) {
    const de = path.join(origen, e.name), a = path.join(destino, e.name);
    if (e.isDirectory()) { copiarPantallas(de, a); continue; }
    const ext = path.extname(e.name).toLowerCase();
    if (!CON_TEXTO.has(ext)) { fs.copyFileSync(de, a); continue; }
    let texto = conBase(fs.readFileSync(de, 'utf8'));
    if (ext === '.html') {
      if (!texto.includes('<head>')) throw new Error(`${de}: no tiene <head> donde cargar el puente.`);
      texto = texto.replace('<head>', `<head>\n<script src="${BASE}/_srv/puente.js"></script>`);
    }
    fs.writeFileSync(a, texto);
  }
}

/** Copia un módulo del servidor cambiando `node:x` por el sustituto de shims/. */
function copiarModulo(de, a, haciaShims) {
  const texto = fs.readFileSync(de, 'utf8').replace(/from 'node:([a-z]+)'/g, (_, m) => `from '${haciaShims}/${m === 'https' ? 'http' : m}.js'`);
  const sinSustituir = /['"]node:/.exec(texto);
  if (sinSustituir) throw new Error(`${de}: queda una importación de Node sin sustituir.`);
  fs.mkdirSync(path.dirname(a), { recursive: true });
  fs.writeFileSync(a, texto);
}

fs.rmSync(SALIDA, { recursive: true, force: true });
copiarPantallas(path.join(MVP, 'public'), SALIDA);

const SRV = path.join(SALIDA, '_srv');
copiarModulo(path.join(MVP, 'server.js'), path.join(SRV, 'server.js'), './shims');
for (const f of fs.readdirSync(path.join(MVP, 'src'))) {
  if (f.endsWith('.js')) copiarModulo(path.join(MVP, 'src', f), path.join(SRV, 'src', f), '../shims');
}
fs.cpSync(path.join(MVP, 'config'), path.join(SRV, 'config'), { recursive: true });
fs.cpSync(NAVEGADOR, SRV, { recursive: true });

// Cada sustituto que se importa tiene que existir.
for (const m of ['http', 'fs', 'path', 'os', 'crypto', 'url', 'events']) {
  if (!fs.existsSync(path.join(SRV, 'shims', m + '.js'))) throw new Error(`Falta el sustituto de node:${m}.`);
}

console.log(`Sitio generado en ${SALIDA} (ruta base: ${BASE || '/'})`);
