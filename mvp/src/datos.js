// Configuración (config/*.json) y almacén de datos (data/db.json).
// Todo lo que cambia según cómo trabaje Integra vive en config/: equipos, catálogo,
// clientes, reglas y base de conocimiento. Aquí solo se carga, se indexa y se persiste.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { EventEmitter } from 'node:events';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIR_DATOS = process.env.IA_DATOS ? path.resolve(process.env.IA_DATOS) : path.join(RAIZ, 'data');
export const DIR_EVIDENCIAS = path.join(DIR_DATOS, 'evidencias');
const FICHERO_DB = path.join(DIR_DATOS, 'db.json');
const VERSION_DB = 5;

/** Bus interno: 'ticket' (cambió un caso), 'sync' (hay algo que enviar a ticketing), 'integracion', 'reglas', 'reinicio'. */
export const bus = new EventEmitter();
bus.setMaxListeners(50);

export const cfg = {};
export const db = {};

const FICHEROS = ['organizacion', 'catalogo', 'clientes', 'reglas', 'kb'];

export function cargarConfig() {
  const crudo = {};
  const hash = crypto.createHash('sha1');
  for (const f of FICHEROS) {
    const txt = fs.readFileSync(path.join(RAIZ, 'config', f + '.json'), 'utf8');
    hash.update(txt);
    crudo[f] = JSON.parse(txt);
  }
  cfg.org = crudo.organizacion;
  cfg.catalogo = crudo.catalogo;
  cfg.clientes = crudo.clientes;
  cfg.reglasBase = crudo.reglas;
  cfg.kb = crudo.kb;
  cfg.hash = hash.digest('hex');
  cfg.idx = {
    equipo: new Map(cfg.org.equipos.map(e => [e.id, e])),
    depto: new Map(cfg.org.departamentos.map(d => [d.id, d])),
    agente: new Map(cfg.org.agentes.map(a => [a.id, a])),
    cliente: new Map(cfg.clientes.map(c => [c.id, c])),
    contacto: new Map(cfg.clientes.flatMap(c => c.contactos.map(k => [k.id, { ...k, clienteId: c.id }]))),
    servicio: new Map(cfg.catalogo.servicios.map(s => [s.id, s])),
    tipo: new Map(cfg.catalogo.tipos.map(t => [t.id, t])),
    kb: new Map(cfg.kb.map(a => [a.id, a])),
  };
}

// ---- Etiquetas legibles -------------------------------------------------------------

export const nombreDepto = equipoId => cfg.idx.depto.get(cfg.idx.equipo.get(equipoId)?.departamento)?.nombre || '';

/** Nombre del departamento, o '' cuando el equipo se llama igual (departamentos con un solo equipo). */
export function nombreDeptoDistinto(equipoId) {
  const e = cfg.idx.equipo.get(equipoId);
  const d = nombreDepto(equipoId);
  return e && d.toLowerCase() === e.nombre.toLowerCase() ? '' : d;
}

export function etiquetaEquipo(id) {
  const e = cfg.idx.equipo.get(id);
  if (!e) return id;
  if (e.nivel === 1) return `${e.nombre} (nivel 1)`;
  const d = nombreDeptoDistinto(id);
  return `${e.nombre}${d ? ' · ' + d : ''} (nivel ${e.nivel})`;
}
export const nombreServicio = id => cfg.idx.servicio.get(id)?.nombre || id;
export const nombreTipo = id => cfg.idx.tipo.get(id)?.tecnico || id;
export const nombrePila = nombre => String(nombre || '').split(' ')[0];

// ---- Persistencia --------------------------------------------------------------------

let pendiente = null;

function escribir() {
  fs.mkdirSync(DIR_DATOS, { recursive: true });
  const json = JSON.stringify(db);
  const tmp = FICHERO_DB + '.tmp';
  try {
    fs.writeFileSync(tmp, json);
    fs.renameSync(tmp, FICHERO_DB);
  } catch {
    fs.writeFileSync(FICHERO_DB, json); // p. ej. si un antivirus bloquea el renombrado
  }
}

/** Guarda en disco agrupando escrituras seguidas. */
export function guardar() {
  if (pendiente) return;
  pendiente = setTimeout(() => { pendiente = null; escribir(); }, 250);
}
export function guardarYa() {
  if (pendiente) { clearTimeout(pendiente); pendiente = null; }
  escribir();
}

function vaciar() {
  for (const k of Object.keys(db)) delete db[k];
}

/** Carga la base de datos o la crea desde la semilla si no existe o si cambió la configuración. */
export function iniciarDb(semilla) {
  fs.mkdirSync(DIR_EVIDENCIAS, { recursive: true });
  if (fs.existsSync(FICHERO_DB)) {
    try {
      const previo = JSON.parse(fs.readFileSync(FICHERO_DB, 'utf8'));
      if (previo.version === VERSION_DB && previo.configHash === cfg.hash) {
        vaciar();
        Object.assign(db, previo);
        return 'cargada';
      }
    } catch { /* fichero dañado: se regenera */ }
  }
  reiniciarDb(semilla);
  return 'nueva';
}

export function reiniciarDb(semilla) {
  vaciar();
  Object.assign(db, { version: VERSION_DB, configHash: cfg.hash });
  fs.rmSync(DIR_EVIDENCIAS, { recursive: true, force: true });
  fs.mkdirSync(DIR_EVIDENCIAS, { recursive: true });
  semilla();
  guardarYa();
}
