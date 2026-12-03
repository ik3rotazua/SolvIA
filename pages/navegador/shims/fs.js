// Sustituto de node:fs: un sistema de ficheros en memoria que se guarda en IndexedDB,
// para que los datos de la demo sobrevivan al cambiar de página o recargar.
export const vfs = new Map(); // ruta → string | Uint8Array
const carpetas = new Set();
const descodificador = new TextDecoder();

const norma = p => String(p).replace(/\\/g, '/');
function noExiste(p) { return Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' }); }

// ---- Persistencia en IndexedDB ----------------------------------------------------------

let prefijoPersistente = null;
let almacen = null; // Promise<IDBDatabase> | null
const pendientes = new Map(); // ruta → valor | undefined (borrar)
let volcado = null;

function abrir() {
  return new Promise((ok, ko) => {
    const pet = indexedDB.open('solvia-pages', 1);
    pet.onupgradeneeded = () => pet.result.createObjectStore('ficheros');
    pet.onsuccess = () => ok(pet.result);
    pet.onerror = () => ko(pet.error);
  });
}

/** Recupera lo guardado bajo `prefijo` y, desde ahora, persiste lo que se escriba ahí. */
export async function cargarPersistido(prefijo) {
  prefijoPersistente = prefijo;
  try {
    almacen = abrir();
    const bd = await almacen;
    await new Promise((ok, ko) => {
      const cursor = bd.transaction('ficheros').objectStore('ficheros').openCursor();
      cursor.onsuccess = () => {
        const c = cursor.result;
        if (!c) { ok(); return; }
        if (String(c.key).startsWith(prefijo)) vfs.set(c.key, c.value);
        c.continue();
      };
      cursor.onerror = () => ko(cursor.error);
    });
  } catch {
    almacen = null; // sin IndexedDB (modo privado, por ejemplo): se trabaja solo en memoria
  }
}

function persistir(ruta) {
  if (!almacen || !prefijoPersistente || !ruta.startsWith(prefijoPersistente)) return;
  pendientes.set(ruta, vfs.get(ruta));
  if (volcado) return;
  volcado = setTimeout(async () => {
    volcado = null;
    const lote = [...pendientes];
    pendientes.clear();
    try {
      const tienda = (await almacen).transaction('ficheros', 'readwrite').objectStore('ficheros');
      for (const [r, v] of lote) { if (v === undefined) tienda.delete(r); else tienda.put(v, r); }
    } catch { /* si falla, la demo sigue en memoria */ }
  }, 50);
}

// ---- La parte de node:fs que usa el servidor ------------------------------------------

function readFileSync(p, formato) {
  const v = vfs.get(norma(p));
  if (v === undefined) throw noExiste(p);
  if (!formato) return typeof v === 'string' ? Buffer.from(v) : v;
  return typeof v === 'string' ? v : descodificador.decode(v);
}

function writeFileSync(p, datos) {
  const ruta = norma(p);
  vfs.set(ruta, typeof datos === 'string' ? datos : new Uint8Array(datos));
  persistir(ruta);
}

function existsSync(p) {
  const ruta = norma(p);
  if (vfs.has(ruta) || carpetas.has(ruta)) return true;
  for (const k of vfs.keys()) if (k.startsWith(ruta + '/')) return true;
  return false;
}

function mkdirSync(p) { carpetas.add(norma(p)); }

function renameSync(de, a) {
  const origen = norma(de), destino = norma(a);
  if (!vfs.has(origen)) throw noExiste(de);
  vfs.set(destino, vfs.get(origen));
  vfs.delete(origen);
  persistir(origen);
  persistir(destino);
}

function rmSync(p) {
  const ruta = norma(p);
  for (const k of [...vfs.keys()]) {
    if (k === ruta || k.startsWith(ruta + '/')) { vfs.delete(k); persistir(k); }
  }
  carpetas.delete(ruta);
}

function stat(p, cb) {
  const ruta = norma(p);
  const v = vfs.get(ruta);
  queueMicrotask(() => {
    if (v !== undefined) cb(null, { isFile: () => true, isDirectory: () => false, size: v.length });
    else if (existsSync(ruta)) cb(null, { isFile: () => false, isDirectory: () => true, size: 0 });
    else cb(noExiste(p));
  });
}

function createReadStream(p) {
  return { pipe(res) { res.end(vfs.get(norma(p))); return res; } };
}

export default { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, rmSync, stat, createReadStream };
