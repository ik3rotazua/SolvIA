// Pruebas de extremo a extremo: arrancan un servidor propio con datos temporales y recorren
// por la API los cuatro flujos del reto con los mismos guiones que usa la demo guiada.
//   npm test
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FLUJOS, crearApi, cliente, agente } from '../public/demo/guiones.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = 4698;
const BASE = `http://127.0.0.1:${PUERTO}`;
const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'integra-asiste-'));
const api = crearApi(BASE);
const T = id => `/api/tickets/${id}`;
const espera = ms => new Promise(r => setTimeout(r, ms));

let salida = '';
const servidor = spawn(process.execPath, ['server.js'], { cwd: RAIZ, env: { ...process.env, PORT: String(PUERTO), IA_DATOS: datos } });
servidor.stdout.on('data', d => { salida += d; });
servidor.stderr.on('data', d => { salida += d; });

async function esperarServidor() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE + '/api/salud')).ok) return; } catch { /* aún no escucha */ }
    await espera(150);
  }
  throw new Error('El servidor no arrancó:\n' + salida);
}

async function hasta(condicion, ms = 6000, que = 'la condición') {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    const v = await condicion();
    if (v) return v;
    await espera(80);
  }
  throw new Error('Tiempo agotado esperando ' + que);
}

async function falla(status, promesa) {
  try { await promesa; } catch (e) { assert.equal(e.status, status, `se esperaba ${status} y llegó ${e.status}: ${e.message}`); return e; }
  assert.fail(`se esperaba un error ${status}`);
}

/** Conexión en vivo de prueba: guarda todo lo que recibe. */
function vivo(ident, peer) {
  const ws = new WebSocket(`ws://127.0.0.1:${PUERTO}/api/vivo?rol=${ident.rol}&id=${ident.id}&peer=${peer}`);
  const recibidos = [];
  ws.addEventListener('message', e => recibidos.push(JSON.parse(e.data)));
  return {
    recibidos,
    abierto: new Promise((ok, ko) => { ws.addEventListener('open', ok); ws.addEventListener('error', ko); }),
    esperar: (pred, que) => hasta(() => recibidos.find(pred), 4000, que),
    cerrar: () => ws.close(),
  };
}

const resultados = [];
async function prueba(nombre, fn) {
  try {
    await fn();
    resultados.push(true);
    console.log('  ✔ ' + nombre);
  } catch (e) {
    resultados.push(false);
    console.log('  ✘ ' + nombre + '\n      ' + String(e.message).split('\n').join('\n      '));
  }
}

async function recorrer(id) {
  const flujo = FLUJOS.find(f => f.id === id);
  const m = {};
  for (const paso of flujo.pasos) {
    if (paso.soloNavegador) continue;
    await paso.hacer({ api, m });
  }
  const ticket = await api.pedir(agente('laura'), 'GET', T(m.ticketId));
  return { m, ticket };
}

const equiposDe = t => t.ruta.map(r => r.equipo);
const escaladosDe = t => t.eventos.filter(e => e.tipo === 'escalado');

try {
  await esperarServidor();
  console.log('\nIntegra Asiste · pruebas de los flujos del reto\n');

  await prueba('Arranque: configuración y datos de ejemplo', async () => {
    const a = await api.pedir(null, 'GET', '/api/arranque');
    assert.ok(a.equipos.some(e => e.nivel === 3), 'hay equipos de nivel 3');
    const ts = await api.pedir(agente('laura'), 'GET', '/api/tickets');
    assert.equal(ts.length, 47);
    for (const f of ['A', 'B', 'C', 'D']) assert.ok(ts.some(t => t.flujo === f), 'histórico con flujo ' + f);
  });

  await prueba('Flujo A · Cliente → CAU → resuelto', async () => {
    const { m, ticket: t } = await recorrer('A');
    assert.ok(m.kbSugerida.includes('KB-102'), 'la KB propone el artículo de desbloqueo');
    assert.equal(t.flujo, 'A');
    assert.equal(t.canal, 'telefono');
    assert.deepEqual(equiposDe(t), ['cau']);
    assert.equal(t.estado, 'cerrado');
    assert.equal(t.resolucion.articuloId, 'KB-102');
    assert.equal(t.valoracion.puntuacion, 5);
  });

  await prueba('Flujo B · Cliente → CAU → nivel 2 de Servicios Gestionados → resuelto', async () => {
    const { m, ticket: t } = await recorrer('B');
    assert.equal(m.propuesta.destino, 'sg-n2', 'las reglas proponen Soporte N2');
    assert.equal(t.flujo, 'B');
    assert.deepEqual(equiposDe(t), ['cau', 'sg-n2']);
    assert.equal(t.evidencias.length, 1);
    assert.equal(t.kb.cliente[0].id, 'KB-103', 'consta el artículo que vio el cliente antes de abrir el caso');
    const e = escaladosDe(t)[0];
    assert.equal(e.actor.nombre, 'Pablo Ruiz');
    assert.equal(e.datos.corregida, false);
    assert.ok(e.texto.length > 10, 'el escalado guarda su motivo');
    assert.ok(e.datos.kb.some(k => k.articuloId === 'KB-103' && k.veredicto === 'aplicado'), 'consta la KB revisada antes de escalar');
    assert.equal(t.estado, 'cerrado');
  });

  await prueba('Flujo C · Cliente → CAU → nivel 2 de otro departamento → resuelto (con corrección humana)', async () => {
    const { m, ticket: t } = await recorrer('C');
    assert.equal(t.canal, 'whatsapp');
    assert.equal(t.servicio, 'erp', 'el clasificador deduce el servicio del texto de WhatsApp');
    assert.equal(m.propuesta.destino, 'apps-erp', 'las reglas proponen Aplicaciones');
    const e = escaladosDe(t)[0];
    assert.equal(e.datos.corregida, true);
    assert.ok(e.datos.motivoCorreccion.length > 10, 'queda el porqué de la corrección');
    assert.equal(t.flujo, 'C');
    assert.deepEqual(equiposDe(t), ['cau', 'it-cloud']);
    assert.ok(m.reglaAprendida, 'el panel convierte el patrón en regla');
    // La próxima vez, la propuesta ya es la buena.
    const nuevo = await api.pedir(agente('laura'), 'POST', '/api/tickets', { canal: 'telefono', contactoId: 'lucia', descripcion: 'El ERP vuelve a dar error al abrir.', servicio: 'erp', tipo: 'averia' });
    const p = await api.pedir(agente('laura'), 'GET', T(nuevo.id) + '/propuesta');
    assert.equal(p.regla.reglaId, m.reglaAprendida);
    assert.equal(p.regla.destino, 'it-cloud');
  });

  let casoD = null;
  await prueba('Flujo D · Cliente → CAU → nivel 2 de otro departamento → nivel 3 → resuelto', async () => {
    const { m, ticket: t } = await recorrer('D');
    casoD = t;
    assert.deepEqual(m.clasificacion, { servicio: 'cloud', tipo: 'lentitud', prioridad: 'P1' });
    assert.equal(m.propuesta1.destino, 'it-cloud');
    assert.equal(m.propuesta2.destino, 'sec-ir', 'tras reclasificar, las reglas proponen nivel 3');
    assert.equal(t.flujo, 'D');
    assert.equal(t.canal, 'email');
    assert.deepEqual(equiposDe(t), ['cau', 'it-cloud', 'sec-ir']);
    assert.deepEqual(t.ruta.map(r => r.nivel), [1, 2, 3]);
    assert.equal(t.tipo, 'seguridad');
    assert.equal(m.alLlegarANivel3.evidencias, 2, 'nivel 3 recibe las dos evidencias');
    assert.equal(m.alLlegarANivel3.saltos, 2);
    const esc = escaladosDe(t);
    assert.equal(esc.length, 2);
    assert.deepEqual(esc.map(e => e.actor.nombre), ['Laura Gómez', 'Marta Iglesias'], 'quién hizo cada salto');
    assert.ok(esc.every(e => e.texto.length > 10 && e.datos.resumen.length > 20), 'cada salto guarda motivo y resumen de traspaso');
    assert.ok(t.eventos.some(e => e.tipo === 'nota' && e.actor.id === 'laura'), 'la nota del CAU sigue en el caso');
    assert.ok(t.eventos.some(e => e.tipo === 'nota' && e.actor.id === 'marta'), 'la nota de Cloud sigue en el caso');
    assert.equal(t.estado, 'cerrado');
  });

  await prueba('El cliente ve estado y equipo, nunca lo interno', async () => {
    const v = await api.pedir(cliente('maria'), 'GET', T(casoD.id));
    assert.equal(v.estado, 'cerrado');
    assert.equal(v.ruta.length, 3);
    assert.equal(v.ruta[2].nombre, 'Respuesta a incidentes');
    assert.ok(!v.eventos.some(e => e.tipo === 'nota' || e.tipo === 'kb_revision' || e.tipo === 'clasificado' || e.tipo === 'sync'), 'sin notas ni revisiones internas');
    assert.equal(v.evidencias.length, 1, 'solo su captura: los registros de Cloud son internos');
    const plano = JSON.stringify(v);
    assert.ok(!plano.includes('fuerza bruta contra el portal de citas desde seis IP'), 'no sale el motivo interno del escalado');
    assert.ok(!plano.includes('motivoCorreccion') && !plano.includes('"regla"'));
    assert.ok(v.eventos.filter(e => e.tipo === 'escalado').every(e => e.texto.includes('no tendrás que repetir nada')));
  });

  await prueba('Antes de escalar hay que revisar la base de conocimiento', async () => {
    const t = await api.pedir(cliente('jordi'), 'POST', '/api/tickets', { canal: 'chat', descripcion: 'La VPN no conecta desde casa y no puedo trabajar.' });
    const e = await falla(409, api.pedir(agente('laura'), 'POST', T(t.id) + '/escalar', { destino: 'red-n2', motivo: 'No conecta tras las comprobaciones.' }));
    assert.ok(e.datos.kbPendientes.includes('KB-103'));
    await falla(400, api.pedir(agente('laura'), 'POST', T(t.id) + '/escalar', { destino: 'red-n2', motivo: '', kbNingunoAplica: true }));
    const p = await api.pedir(agente('laura'), 'GET', T(t.id) + '/propuesta');
    assert.equal(p.regla.destino, 'red-n2');
    // Cambiar el destino propuesto exige explicar por qué.
    await falla(400, api.pedir(agente('laura'), 'POST', T(t.id) + '/escalar', { destino: 'it-infra', motivo: 'Creo que es del servidor VPN.', kbNingunoAplica: true }));
    const ok = await api.pedir(agente('laura'), 'POST', T(t.id) + '/escalar', { destino: 'it-infra', motivo: 'Creo que es del servidor VPN.', motivoCorreccion: 'El concentrador VPN de este cliente es un servidor de Infraestructura.', kbNingunoAplica: true });
    assert.equal(ok.equipo, 'it-infra');
    assert.equal(ok.tecnico, null);
    // Desde nivel 2 también se puede escalar, y volver a cambiar de departamento.
    const otra = await api.pedir(agente('javier'), 'POST', T(t.id) + '/escalar', { destino: 'red-n2', motivo: 'El servidor VPN está bien: el problema es del cortafuegos.', motivoCorreccion: 'Revisado el servidor, no es de Infraestructura.', kbNingunoAplica: true });
    assert.deepEqual(equiposDe(otra), ['cau', 'it-infra', 'red-n2']);
  });

  await prueba('Permisos: cada cliente ve solo lo suyo y cada equipo actúa solo en su cola', async () => {
    await falla(403, api.pedir(cliente('jordi'), 'GET', T(casoD.id)));
    await falla(401, api.pedir(null, 'GET', '/api/tickets'));
    const t = await api.pedir(cliente('maria'), 'POST', '/api/tickets', { canal: 'chat', descripcion: 'La impresora de la consulta 2 no imprime.' });
    await falla(403, api.pedir(cliente('maria'), 'POST', T(t.id) + '/notas', { texto: 'x' }));
    await falla(403, api.pedir(agente('marta'), 'POST', T(t.id) + '/resolver', { solucion: 'No es mi cola.' }));
    await falla(404, api.pedir(cliente('maria'), 'GET', '/api/kb/KB-203'));
    const suyos = await api.pedir(cliente('maria'), 'GET', '/api/tickets');
    assert.ok(suyos.length >= 2 && suyos.every(x => x.contactoId === 'maria'));
  });

  await prueba('Tiempo real: el cliente recibe los cambios de su caso y solo del suyo', async () => {
    const maria = vivo(cliente('maria'), 'p-maria');
    const consola = vivo(agente('laura'), 'p-laura');
    await Promise.all([maria.abierto, consola.abierto]);
    const t = await api.pedir(cliente('maria'), 'POST', '/api/tickets', { canal: 'chat', descripcion: 'No me funciona el teclado del portátil.' });
    await consola.esperar(x => x.t === 'ticket' && x.ticket.id === t.id, 'el aviso en la consola');
    await api.pedir(agente('laura'), 'POST', T(t.id) + '/notas', { texto: 'Nota interna de prueba.' });
    await api.pedir(agente('laura'), 'POST', T(t.id) + '/mensajes', { texto: 'Hola, María.' });
    const aviso = await maria.esperar(x => x.t === 'ticket' && x.ticket.id === t.id && x.ticket.eventos.some(e => e.tipo === 'mensaje'), 'el mensaje en la app del cliente');
    assert.ok(!aviso.ticket.eventos.some(e => e.tipo === 'nota'), 'la nota interna no viaja al cliente');
    await api.pedir(cliente('jordi'), 'POST', '/api/tickets', { canal: 'chat', descripcion: 'El ratón no responde.' });
    await espera(300);
    assert.ok(maria.recibidos.filter(x => x.t === 'ticket').every(x => x.ticket.contactoId === 'maria'));
    maria.cerrar(); consola.cerrar();
  });

  await prueba('Videoasistencia: llamada, aceptación, señalización en los dos sentidos y registro en el caso', async () => {
    const t = await api.pedir(cliente('jordi'), 'POST', '/api/tickets', { canal: 'video', descripcion: 'El router tiene una luz naranja parpadeando.' });
    await api.pedir(agente('laura'), 'POST', T(t.id) + '/tomar', {});
    const tecnico = vivo(agente('laura'), 'p-tec');
    const movil = vivo(cliente('jordi'), 'p-movil');
    await Promise.all([tecnico.abierto, movil.abierto]);
    const r = await api.pedir(agente('laura'), 'POST', T(t.id) + '/video/llamar', { peer: 'p-tec' });
    assert.equal(r.destinatarios, 1);
    const suena = await movil.esperar(x => x.t === 'video' && x.accion === 'llamando', 'que suene el móvil');
    assert.equal(suena.de.nombre, 'CAU', 'el cliente ve el equipo, no el nombre del técnico');
    await api.pedir(cliente('jordi'), 'POST', T(t.id) + '/video/responder', { peer: 'p-movil', aceptar: true });
    await tecnico.esperar(x => x.t === 'video' && x.accion === 'aceptada', 'la aceptación');
    await api.pedir(agente('laura'), 'POST', T(t.id) + '/video/senal', { peer: 'p-tec', datos: { sdp: { type: 'offer', sdp: 'v=0' } } });
    assert.equal((await movil.esperar(x => x.accion === 'senal', 'la oferta')).datos.sdp.type, 'offer');
    await api.pedir(cliente('jordi'), 'POST', T(t.id) + '/video/senal', { peer: 'p-movil', datos: { sdp: { type: 'answer', sdp: 'v=0' } } });
    assert.equal((await tecnico.esperar(x => x.accion === 'senal', 'la respuesta')).datos.sdp.type, 'answer');
    await api.pedir(cliente('jordi'), 'POST', T(t.id) + '/video/colgar', { peer: 'p-movil' });
    await tecnico.esperar(x => x.accion === 'colgada', 'el fin de la llamada');
    const fin = await api.pedir(agente('laura'), 'GET', T(t.id));
    assert.deepEqual(fin.eventos.filter(e => e.tipo === 'video').map(e => e.datos.fase), ['inicio', 'fin']);
    tecnico.cerrar(); movil.cerrar();
  });

  await prueba('Ticketing: cada caso se crea y se mantiene al día en la herramienta externa', async () => {
    const itsm = { Authorization: 'Bearer demo-integra-asiste' };
    await hasta(async () => (await api.pedir(null, 'GET', '/api/integracion')).cola.length === 0, 8000, 'que se vacíe la cola');
    const t = await api.pedir(agente('laura'), 'GET', T(casoD.id));
    assert.match(t.externo.id, /^INC\d{7}$/);
    assert.equal(t.externo.herramienta, 'servicenow', 'Clínicas Aurora trabaja con ServiceNow');
    const inc = (await (await fetch(`${BASE}/sim/itsm/servicenow/api/v1/incidents/${t.externo.id}`, { headers: itsm })).json()).result;
    assert.equal(inc.fields.correlation_id, casoD.id);
    assert.equal(inc.fields.state, 'Closed');
    assert.equal(inc.fields.u_support_level, 3);
    assert.ok(inc.fields.assignment_group.startsWith('Respuesta a incidentes'));
    assert.equal(inc.attachments.length, 2, 'las evidencias también llegan');
    assert.ok(inc.activity.filter(a => a.type === 'work_note' && a.text.startsWith('Escalado de')).length === 2, 'los dos escalados con su motivo');
    assert.equal((await fetch(`${BASE}/sim/itsm/todas/api/v1/incidents`, { headers: { Authorization: 'Bearer otro' } })).status, 401);
  });

  await prueba('Ticketing: si la herramienta se cae, la app sigue y la cola se vacía al volver', async () => {
    await api.pedir(agente('laura'), 'POST', '/api/integracion/caida', { activa: true });
    const t = await api.pedir(cliente('carlos'), 'POST', '/api/tickets', { canal: 'chat', descripcion: 'Outlook no sincroniza desde ayer.' });
    await api.pedir(agente('laura'), 'POST', T(t.id) + '/mensajes', { texto: 'Lo reviso.' });
    const caida = await hasta(async () => { const i = await api.pedir(null, 'GET', '/api/integracion'); return i.estado === 'reintentando' ? i : null; }, 5000, 'el estado «reintentando»');
    assert.ok(caida.cola.length >= 2);
    assert.equal((await api.pedir(agente('laura'), 'GET', T(t.id))).externo, null);
    await api.pedir(agente('laura'), 'POST', '/api/integracion/caida', { activa: false });
    await hasta(async () => (await api.pedir(null, 'GET', '/api/integracion')).cola.length === 0, 8000, 'que se vacíe la cola');
    assert.match((await api.pedir(agente('laura'), 'GET', T(t.id))).externo.id, /^SD-\d{4}$/, 'Gestoría Lumen trabaja con Jira');
  });

  await prueba('Ticketing en sentido contrario: una nota escrita en la herramienta llega al caso', async () => {
    const t = await api.pedir(agente('laura'), 'GET', T(casoD.id));
    const r = await fetch(`${BASE}/sim/itsm/servicenow/api/v1/incidents/${t.externo.id}/work_notes`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer demo-integra-asiste' },
      body: JSON.stringify({ text: 'Revisado por el gestor del servicio.', author: 'Gestora ITSM' }),
    });
    assert.equal((await r.json()).webhook, 'entregado');
    const despues = await api.pedir(agente('laura'), 'GET', T(casoD.id));
    const nota = despues.eventos.find(e => e.tipo === 'nota' && e.texto === 'Revisado por el gestor del servicio.');
    assert.equal(nota.datos.origen, 'ticketing');
    await espera(400);
    const inc = (await (await fetch(`${BASE}/sim/itsm/servicenow/api/v1/incidents/${t.externo.id}`, { headers: { Authorization: 'Bearer demo-integra-asiste' } })).json()).result;
    assert.equal(inc.activity.filter(a => a.text === 'Revisado por el gestor del servicio.').length, 1, 'sin eco de vuelta');
    assert.equal((await fetch(`${BASE}/api/integracion/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 401);
  });

  await prueba('Ticketing: cada cliente en su herramienta, con su numeración y su vocabulario', async () => {
    const itsm = { Authorization: 'Bearer demo-integra-asiste' };
    await hasta(async () => (await api.pedir(null, 'GET', '/api/integracion')).cola.length === 0, 8000, 'que se vacíe la cola');
    const i = await api.pedir(null, 'GET', '/api/integracion');
    assert.deepEqual(i.herramientas.map(h => h.id), ['jira', 'servicenow', 'ektnet']);
    assert.ok(i.herramientas.every(h => h.casos > 0 && h.clientes.length > 0));
    assert.equal(i.mapeo.columnas.length, 4, 'una columna por herramienta');
    const todas = await (await fetch(`${BASE}/sim/itsm/todas/api/v1/incidents`, { headers: itsm })).json();
    const formato = { jira: /^SD-\d{4}$/, servicenow: /^INC\d{7}$/, ektnet: /^EKT-\d{6}$/ };
    assert.ok(todas.result.length > 0 && todas.result.every(x => formato[x.tool].test(x.number)));
    // Bodegas Valdeolmo trabaja con EKTNET.
    const t = await api.pedir(cliente('lucia'), 'POST', '/api/tickets', { canal: 'formulario', descripcion: 'La copia de seguridad de anoche ha fallado.' });
    const ext = await hasta(async () => (await api.pedir(agente('laura'), 'GET', T(t.id))).externo, 6000, 'el alta en la herramienta');
    assert.equal(ext.herramienta, 'ektnet');
    const inc = (await (await fetch(`${BASE}/sim/itsm/ektnet/api/v1/incidents/${ext.id}`, { headers: itsm })).json()).result;
    assert.equal(inc.fields.referencia_externa, t.id);
    assert.equal(inc.fields.estado, 'Abierto');
    assert.equal((await fetch(`${BASE}/sim/itsm/jira/api/v1/incidents/${ext.id}`, { headers: itsm })).status, 404, 'no existe en otra herramienta');
  });

  await prueba('Técnico dedicado y devolución al CAU', async () => {
    const c = await api.pedir(agente('laura'), 'POST', '/api/tickets', { canal: 'telefono', contactoId: 'carlos', descripcion: 'El portátil no enciende desde esta mañana.', servicio: 'puesto', tipo: 'averia' });
    const esc = await api.pedir(agente('laura'), 'POST', T(c.id) + '/escalar', { destino: 'sg-n2', motivo: 'No arranca tras las comprobaciones básicas.', kbNingunoAplica: true });
    assert.equal(esc.tecnico, 'samuel', 'Gestoría Lumen tiene a Samuel como técnico dedicado');
    assert.equal(esc.estado, 'en_curso');
    assert.ok(esc.eventos.some(e => e.tipo === 'tomado' && e.datos?.dedicado));
    // Devolver al CAU no exige revisar la KB ni explicar una corrección.
    const dev = await api.pedir(agente('samuel'), 'POST', T(c.id) + '/escalar', { destino: 'cau', motivo: 'No es de Soporte N2: es una avería del cargador, hay que gestionar la garantía.' });
    const ult = escaladosDe(dev).pop();
    assert.equal(dev.equipo, 'cau');
    assert.equal(ult.datos.devolucion, true);
    assert.equal(ult.datos.corregida, false);
    assert.equal(ult.datos.regla, null);
    const v = await api.pedir(cliente('carlos'), 'GET', T(c.id));
    const pub = v.eventos.filter(e => e.tipo === 'escalado').pop();
    assert.equal(pub.datos.devolucion, true);
    assert.ok(pub.texto.includes('vuelve al CAU'));
    assert.ok((await api.pedir(agente('laura'), 'GET', '/api/panel')).escalado.devueltos >= 1, 'el panel cuenta las devoluciones');
  });

  await prueba('Correo: un mensaje abre un caso y la respuesta se añade al mismo', async () => {
    const r1 = await api.pedir(null, 'POST', '/api/canales/email', { de: 'sara.diez@gestorialumen.example', asunto: 'No puedo imprimir', cuerpo: 'La impresora de la entrada aparece sin conexión.' });
    assert.equal(r1.nuevo, true);
    const t = await api.pedir(agente('laura'), 'GET', T(r1.ticketId));
    assert.equal(t.canal, 'email');
    assert.equal(t.servicio, 'impresion');
    const r2 = await api.pedir(null, 'POST', '/api/canales/email', { de: 'sara.diez@gestorialumen.example', asunto: `RE: [${r1.ticketId}] No puedo imprimir`, cuerpo: 'Ya he probado a apagarla y encenderla.' });
    assert.deepEqual(r2, { ticketId: r1.ticketId, nuevo: false });
    await falla(404, api.pedir(null, 'POST', '/api/canales/email', { de: 'desconocido@otra.example', asunto: 'Hola', cuerpo: 'Hola' }));
  });

  await prueba('El cliente puede reabrir un caso resuelto si el problema continúa', async () => {
    const t = await api.pedir(cliente('carlos'), 'POST', '/api/tickets', { canal: 'chat', descripcion: 'El escáner no envía los documentos al correo.' });
    await api.pedir(agente('pablo'), 'POST', T(t.id) + '/resolver', { solucion: 'Reconfigurado el envío por correo del escáner.' });
    const r = await api.pedir(cliente('carlos'), 'POST', T(t.id) + '/reabrir', { motivo: 'Sigue sin llegar nada.' });
    assert.equal(r.estado, 'en_curso');
    assert.equal(r.tecnico, null, 'el cliente no ve el nombre del técnico');
    assert.equal(r.asignado, true, 'pero sí que alguien se ocupa');
    assert.equal((await api.pedir(agente('laura'), 'GET', T(t.id))).tecnico, 'pablo');
    await falla(409, api.pedir(cliente('carlos'), 'POST', T(t.id) + '/confirmar', { puntuacion: 5 }));
  });

  await prueba('Evidencias: se sirven aisladas y no se puede salir de la carpeta pública', async () => {
    const ev = casoD.evidencias[0];
    const r = await fetch(BASE + ev.url);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-security-policy'), /sandbox/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    for (const mala of ['/..%2f..%2fpackage.json', '/%2e%2e/%2e%2e/server.js', '/cliente/..%5c..%5cserver.js']) {
      const x = await fetch(BASE + mala);
      assert.notEqual(x.status, 200, 'no debe servir ' + mala);
    }
  });

  await prueba('Reiniciar la demo devuelve los datos de partida', async () => {
    await api.pedir(null, 'POST', '/api/demo/reiniciar', {});
    assert.equal((await api.pedir(agente('laura'), 'GET', '/api/tickets')).length, 47);
    assert.equal((await api.pedir(null, 'GET', '/api/reglas')).reglas.length, 21);
  });
} catch (e) {
  resultados.push(false);
  console.log('\n  ✘ Error general: ' + e.message);
} finally {
  servidor.kill();
  await espera(300);
  try { fs.rmSync(datos, { recursive: true, force: true }); } catch { /* puede seguir bloqueado un instante */ }
}

const ok = resultados.filter(Boolean).length;
console.log(`\n  ${ok} de ${resultados.length} pruebas correctas\n`);
if (ok !== resultados.length) {
  if (salida.includes('[error]')) console.log('Salida del servidor:\n' + salida);
  process.exit(1);
}
