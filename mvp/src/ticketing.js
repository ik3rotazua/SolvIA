// Integración con las herramientas de ticketing.
//
// Integra trabaja con varias (Jira, EKTNET y ServiceNow) según el cliente. El dominio no sabe
// cuál hay detrás: solo emite trabajos ('crear', 'actualizar', 'comentario', 'adjunto'). Este
// módulo los guarda en una cola persistente y los envía por HTTP con el ADAPTADOR de la
// herramienta que usa ese cliente. Si la herramienta no responde, la app sigue funcionando y
// la cola se vacía sola cuando vuelve.
//
// Cada herramienta tiene su vocabulario (nombres de campos, estados y prioridades). En la demo
// las tres hablan con el simulador incluido; para conectar las reales hay que sustituir las
// cuatro funciones de `adaptador` por llamadas a la API de cada una.
import { cfg, db, bus, guardar, nombreDeptoDistinto, nombreServicio, nombreTipo } from './datos.js';

export const TOKEN_API = 'demo-integra-asiste';
export const SECRETO_WEBHOOK = 'demo-webhook-integra';
export const AGENTE_USUARIO = 'IntegraAsiste-Conector/1.0';

export const conexion = { base: '' }; // la fija server.js al arrancar: …/sim/itsm

/** Campos de un caso que se sincronizan, con su nombre para la tabla de mapeo. */
const LOGICOS = [
  ['caso', 'Identificador del caso'], ['asunto', 'Asunto'], ['descripcion', 'Descripción'], ['cliente', 'Cliente'],
  ['contacto', 'Contacto'], ['canal', 'Canal de entrada'], ['tipo', 'Tipo de incidencia'], ['servicio', 'Servicio afectado'],
  ['prioridad', 'Prioridad'], ['estado', 'Estado'], ['equipo', 'Equipo que lo lleva'], ['nivel', 'Nivel'],
  ['tecnico', 'Técnico'], ['solucion', 'Solución'],
];

/**
 * Vocabulario de cada herramienta. Los campos `cf_…` de Jira y `u_…` de ServiceNow son campos
 * personalizados: habrá que crearlos o sustituirlos por los que ya existan en cada instancia.
 * De EKTNET no conocemos la API: su vocabulario es genérico hasta confirmarlo.
 */
export const HERRAMIENTAS = {
  jira: {
    id: 'jira', nombre: 'Jira', prefijo: 'SD-', digitos: 4, inicio: 2400,
    campos: { caso: 'cf_referencia_externa', asunto: 'summary', descripcion: 'description', cliente: 'organization', contacto: 'reporter', canal: 'cf_canal',
      tipo: 'issuetype', servicio: 'components', prioridad: 'priority', estado: 'status', equipo: 'cf_equipo', nivel: 'cf_nivel', tecnico: 'assignee', solucion: 'cf_solucion' },
    estados: { abierto: 'Waiting for support', en_curso: 'In Progress', esperando_cliente: 'Waiting for customer', resuelto: 'Resolved', cerrado: 'Closed' },
    prioridades: { P1: 'Highest', P2: 'High', P3: 'Medium', P4: 'Low' },
    otros: { publico: 'comentario público', interno: 'comentario interno', adjunto: 'attachment' },
  },
  servicenow: {
    id: 'servicenow', nombre: 'ServiceNow', prefijo: 'INC', digitos: 7, inicio: 10400,
    campos: { caso: 'correlation_id', asunto: 'short_description', descripcion: 'description', cliente: 'company', contacto: 'caller_id', canal: 'contact_type',
      tipo: 'category', servicio: 'business_service', prioridad: 'priority', estado: 'state', equipo: 'assignment_group', nivel: 'u_support_level', tecnico: 'assigned_to', solucion: 'close_notes' },
    estados: { abierto: 'New', en_curso: 'In Progress', esperando_cliente: 'On Hold', resuelto: 'Resolved', cerrado: 'Closed' },
    prioridades: { P1: '1 - Critical', P2: '2 - High', P3: '3 - Moderate', P4: '4 - Low' },
    otros: { publico: 'comments', interno: 'work_notes', adjunto: 'attachment' },
  },
  ektnet: {
    id: 'ektnet', nombre: 'EKTNET', prefijo: 'EKT-', digitos: 6, inicio: 5200, pendiente: true,
    campos: { caso: 'referencia_externa', asunto: 'asunto', descripcion: 'descripcion', cliente: 'cliente', contacto: 'contacto', canal: 'canal',
      tipo: 'tipo', servicio: 'servicio', prioridad: 'prioridad', estado: 'estado', equipo: 'grupo', nivel: 'nivel', tecnico: 'tecnico', solucion: 'solucion' },
    estados: { abierto: 'Abierto', en_curso: 'En curso', esperando_cliente: 'En espera', resuelto: 'Resuelto', cerrado: 'Cerrado' },
    prioridades: { P1: 'Crítica', P2: 'Alta', P3: 'Media', P4: 'Baja' },
    otros: { publico: 'comentario', interno: 'nota interna', adjunto: 'adjunto' },
  },
};

/** La herramienta que usa el cliente del caso (config/clientes.json → ticketing). */
export function herramientaDe(t) {
  return HERRAMIENTAS[cfg.idx.cliente.get(t.clienteId)?.ticketing] || HERRAMIENTAS.servicenow;
}

/** El caso traducido al vocabulario de su herramienta. */
export function camposItsm(t, H = herramientaDe(t)) {
  const cliente = cfg.idx.cliente.get(t.clienteId);
  const contacto = cfg.idx.contacto.get(t.contactoId);
  const eq = cfg.idx.equipo.get(t.equipo);
  const depto = nombreDeptoDistinto(eq.id);
  const valores = {
    caso: t.id,
    asunto: t.asunto,
    descripcion: t.descripcion,
    cliente: cliente.nombre,
    contacto: contacto.nombre,
    canal: t.canal,
    tipo: nombreTipo(t.tipo),
    servicio: nombreServicio(t.servicio),
    prioridad: H.prioridades[t.prioridad] || t.prioridad,
    estado: H.estados[t.estado] || t.estado,
    equipo: eq.nivel === 1 || !depto ? eq.nombre : `${eq.nombre} (${depto})`,
    nivel: eq.nivel,
    tecnico: t.tecnico ? cfg.idx.agente.get(t.tecnico)?.nombre || '' : '',
    solucion: t.resolucion ? t.resolucion.solucion : '',
  };
  const out = {};
  for (const [logico] of LOGICOS) out[H.campos[logico]] = valores[logico];
  return out;
}

async function llamar(H, metodo, ruta, cuerpo) {
  const r = await fetch(`${conexion.base}/${H.id}/api/v1${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN_API, 'User-Agent': AGENTE_USUARIO },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(6000),
  });
  let datos = null;
  try { datos = await r.json(); } catch { /* respuesta sin cuerpo */ }
  if (!r.ok) {
    const e = new Error(datos?.error || `${H.nombre} respondió ${r.status}`);
    e.http = r.status;
    throw e;
  }
  return { http: r.status, datos };
}

/** Las cuatro operaciones del conector. En la demo van contra el simulador de cada herramienta. */
const adaptador = {
  crear: (H, t) => llamar(H, 'POST', '/incidents', camposItsm(t, H)),
  actualizar: (H, t) => llamar(H, 'PATCH', '/incidents/' + t.externo.id, camposItsm(t, H)),
  comentar: (H, t, j) => llamar(H, 'POST', `/incidents/${t.externo.id}/comments`, { text: j.texto, internal: !!j.interno, author: j.autor }),
  adjuntar: (H, t, j) => llamar(H, 'POST', `/incidents/${t.externo.id}/attachments`, { file_name: j.nombre, content_type: j.mime, size: j.tamano, url: j.url, author: j.autor }),
};

const NOMBRE_OP = { crear: 'Crear ticket', actualizar: 'Actualizar campos', comentario: 'Añadir comentario', adjunto: 'Adjuntar evidencia' };

function registrar(entrada) {
  const reg = db.integracion.registro;
  // Durante una caída no se llena el registro: se actualiza la última línea del mismo trabajo.
  if (!entrada.ok && reg[0] && !reg[0].ok && reg[0].trabajoId === entrada.trabajoId) {
    Object.assign(reg[0], entrada);
  } else {
    reg.unshift(entrada);
    if (reg.length > 150) reg.length = 150;
  }
}

let procesando = false;
let reintento = null;

export function encolar(trabajo) {
  db.integracion.cola.push({ id: 'j' + (++db.seq.trabajo), creado: new Date().toISOString(), intentos: 0, error: null, ...trabajo });
  guardar();
  procesarCola();
}

/** Envía la cola en orden. Si un envío falla, se detiene y reintenta con espera creciente. */
export async function procesarCola() {
  if (procesando) return;
  procesando = true;
  clearTimeout(reintento);
  let huboCambios = false;
  try {
    while (db.integracion.cola.length) {
      const j = db.integracion.cola[0];
      const t = db.tickets.find(x => x.id === j.ticketId);
      if (!t) { db.integracion.cola.shift(); continue; }
      const H = herramientaDe(t);
      const t0 = Date.now();
      let op = j.op;
      const linea = (ok, r, detalle) => ({
        cuando: new Date().toISOString(), ok, trabajoId: j.id, op, nombre: NOMBRE_OP[op] || op, herramienta: H.nombre,
        ticketId: t.id, externoId: t.externo?.id || '', http: r.http || 0, ms: Date.now() - t0, detalle, intentos: j.intentos + (ok ? 1 : 0),
      });
      try {
        let r;
        if (!t.externo) {
          // Sin ticket externo todavía: lo primero es crearlo, sea cual sea el trabajo.
          op = 'crear';
          r = await adaptador.crear(H, t);
          t.externo = { herramienta: H.id, nombreHerramienta: H.nombre, id: r.datos.number, url: r.datos.url || '', creado: new Date().toISOString() };
          bus.emit('ticket-externo', t);
          if (j.op !== 'crear') {
            registrar({ ...linea(true, r, t.asunto), trabajoId: j.id + 'c' });
            huboCambios = true;
            continue; // ahora sí, el trabajo original
          }
        } else if (j.op === 'crear') {
          r = { http: 200 }; // ya existía: nada que hacer
        } else if (j.op === 'actualizar') {
          r = await adaptador.actualizar(H, t);
        } else if (j.op === 'comentario') {
          r = await adaptador.comentar(H, t, j);
        } else if (j.op === 'adjunto') {
          r = await adaptador.adjuntar(H, t, j);
        } else {
          r = { http: 0 };
        }
        db.integracion.cola.shift();
        huboCambios = true;
        registrar(linea(true, r, j.motivo || j.texto || j.nombre || t.asunto));
      } catch (e) {
        j.intentos++;
        j.error = e.message;
        huboCambios = true;
        registrar(linea(false, { http: e.http }, e.message));
        reintento = setTimeout(procesarCola, Math.min(15000, 1000 * 2 ** Math.min(j.intentos, 4)));
        break;
      }
    }
  } finally {
    procesando = false;
    if (huboCambios) { guardar(); bus.emit('integracion'); }
  }
}

export function estadoIntegracion() {
  const reg = db.integracion.registro;
  const ok = reg.filter(r => r.ok);
  const lista = Object.values(HERRAMIENTAS);
  return {
    base: conexion.base,
    caida: !!db.integracion.caida,
    estado: db.integracion.cola.some(j => j.error) ? 'reintentando' : 'conectado',
    herramientas: lista.map(h => ({
      id: h.id, nombre: h.nombre, pendiente: !!h.pendiente,
      clientes: cfg.clientes.filter(c => c.ticketing === h.id).map(c => c.nombre),
      casos: db.tickets.filter(t => t.externo?.herramienta === h.id).length,
    })),
    cola: db.integracion.cola.map(j => ({ id: j.id, op: j.op, nombre: NOMBRE_OP[j.op] || j.op, ticketId: j.ticketId, creado: j.creado, intentos: j.intentos, error: j.error })),
    registro: reg.slice(0, 60),
    totales: {
      enviados: ok.length,
      fallidos: reg.length - ok.length,
      msMedio: ok.length ? Math.round(ok.reduce((s, r) => s + r.ms, 0) / ok.length) : 0,
      sincronizados: db.tickets.filter(t => t.externo).length,
      casos: db.tickets.length,
    },
    mapeo: {
      columnas: ['En la app', ...lista.map(h => h.nombre)],
      filas: [
        ...LOGICOS.map(([logico, nombre]) => [nombre, ...lista.map(h => h.campos[logico])]),
        ['Mensaje al cliente', ...lista.map(h => h.otros.publico)],
        ['Nota interna y motivo de escalado', ...lista.map(h => h.otros.interno)],
        ['Evidencia', ...lista.map(h => h.otros.adjunto)],
      ],
    },
  };
}

export function fijarCaida(activa) {
  db.integracion.caida = !!activa;
  guardar();
  bus.emit('integracion');
  if (!activa) procesarCola();
}
