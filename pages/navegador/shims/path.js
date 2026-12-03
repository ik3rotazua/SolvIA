// Sustituto de node:path, solo con rutas de tipo POSIX.
const sep = '/';

function normalizar(ruta) {
  const absoluta = ruta.startsWith('/');
  const partes = [];
  for (const p of ruta.split('/')) {
    if (!p || p === '.') continue;
    if (p === '..') { if (partes.length && partes[partes.length - 1] !== '..') partes.pop(); else if (!absoluta) partes.push('..'); }
    else partes.push(p);
  }
  return (absoluta ? '/' : '') + partes.join('/') || (absoluta ? '/' : '.');
}

const join = (...trozos) => normalizar(trozos.filter(Boolean).join('/'));

function resolve(...trozos) {
  let ruta = '';
  for (const t of trozos) ruta = String(t).startsWith('/') ? String(t) : ruta + '/' + t;
  return normalizar(ruta.startsWith('/') ? ruta : '/' + ruta);
}

function dirname(ruta) {
  const i = ruta.lastIndexOf('/');
  return i <= 0 ? (i === 0 ? '/' : '.') : ruta.slice(0, i);
}

function extname(ruta) {
  const nombre = ruta.slice(ruta.lastIndexOf('/') + 1);
  const i = nombre.lastIndexOf('.');
  return i <= 0 ? '' : nombre.slice(i);
}

export default { sep, join, resolve, dirname, extname, normalize: normalizar };
