export const files = new Map();
const directories = new Set();
const decoder = new TextDecoder();

const normalize = filePath => String(filePath).replace(/\\/g, '/');
const notFound = filePath => Object.assign(new Error('ENOENT: ' + filePath), { code: 'ENOENT' });

let persistedPrefix = null;
let database = null;
const pendingWrites = new Map();
let flushTimer = null;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('solvia-pages-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadPersisted(prefix) {
  persistedPrefix = prefix;
  try {
    database = openDatabase();
    const db = await database;
    await new Promise((resolve, reject) => {
      const request = db.transaction('files').objectStore('files').openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) { resolve(); return; }
        if (String(cursor.key).startsWith(prefix)) files.set(cursor.key, cursor.value);
        cursor.continue();
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    database = null;
  }
}

function persist(filePath) {
  if (!database || !persistedPrefix || !filePath.startsWith(persistedPrefix)) return;
  pendingWrites.set(filePath, files.get(filePath));
  if (flushTimer) return;
  flushTimer = setTimeout(async () => {
    flushTimer = null;
    const batch = [...pendingWrites];
    pendingWrites.clear();
    try {
      const store = (await database).transaction('files', 'readwrite').objectStore('files');
      for (const [key, value] of batch) { if (value === undefined) store.delete(key); else store.put(value, key); }
    } catch {
      database = null;
    }
  }, 50);
}

function readFileSync(filePath, encoding) {
  const content = files.get(normalize(filePath));
  if (content === undefined) throw notFound(filePath);
  if (!encoding) return typeof content === 'string' ? Buffer.from(content) : content;
  return typeof content === 'string' ? content : decoder.decode(content);
}

function writeFileSync(filePath, data) {
  const key = normalize(filePath);
  files.set(key, typeof data === 'string' ? data : new Uint8Array(data));
  persist(key);
}

function existsSync(filePath) {
  const key = normalize(filePath);
  if (files.has(key) || directories.has(key)) return true;
  for (const existing of files.keys()) if (existing.startsWith(key + '/')) return true;
  return false;
}

function mkdirSync(directory) { directories.add(normalize(directory)); }

function renameSync(from, to) {
  const source = normalize(from), target = normalize(to);
  if (!files.has(source)) throw notFound(from);
  files.set(target, files.get(source));
  files.delete(source);
  persist(source);
  persist(target);
}

function rmSync(filePath) {
  const key = normalize(filePath);
  for (const existing of [...files.keys()]) {
    if (existing === key || existing.startsWith(key + '/')) { files.delete(existing); persist(existing); }
  }
  directories.delete(key);
}

function stat(filePath, callback) {
  const key = normalize(filePath);
  const content = files.get(key);
  queueMicrotask(() => {
    if (content !== undefined) callback(null, { isFile: () => true, isDirectory: () => false, size: content.length });
    else if (existsSync(key)) callback(null, { isFile: () => false, isDirectory: () => true, size: 0 });
    else callback(notFound(filePath));
  });
}

function createReadStream(filePath) {
  return { pipe(response) { response.end(files.get(normalize(filePath))); return response; } };
}

export default { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, rmSync, stat, createReadStream };
