// Ciclo de vida de un caso. Un único ticket de principio a fin: todo lo que ocurre
// (mensajes, notas, evidencias, revisiones de la base de conocimiento, escalados)
// se añade a `eventos` y viaja con el caso cuando cambia de nivel o de departamento.
import { cfg, db, bus, guardar, etiquetaEquipo, nombreDeptoDistinto, nombreServicio, nombreTipo, nombrePila } from './datos.js';
import { buscarKb, clasificarTexto, proponerDestino } from './inteligencia.js';
import { recortar, resumirAsunto } from './texto.js';

export class ErrorApi extends Error {
  constructor(status, mensaje, extra) {
    super(mensaje);
    this.status = status;
    this.extra = extra || null;
  }
}

const iso = () => new Date().toISOString();
const ABIERTOS = new Set(['abierto', 'en_curso', 'esperando_cliente']);

// ---- Actores y permisos ----------------------------------------------------------------

export const SISTEMA = { rol: 'sistema', id: 'sistema', nombre: 'Integra Asiste' };

/** Convierte la identidad de la petición ({rol, id}) en un actor con nombre. */
export function actorDe(ident) {
  if (ident?.rol === 'cliente') {
    const c = cfg.idx.contacto.get(ident.id);
    if (!c) throw new ErrorApi(401, 'Contacto de cliente desconocido.');
    return { rol: 'cliente', id: c.id, nombre: c.nombre, clienteId: c.clienteId };
  }
  if (ident?.rol === 'agente') {
    const a = cfg.idx.agente.get(ident.id);
    if (!a) throw new ErrorApi(401, 'Técnico desconocido.');
    return { rol: 'agente', id: a.id, nombre: a.nombre, equipo: a.equipo };
  }
  throw new ErrorApi(401, 'Falta identificarse.');
}

export function buscarTicket(id) {
  const t = db.tickets.find(x => x.id === id);
  if (!t) throw new ErrorApi(404, `No existe el caso ${id}.`);
  return t;
}

export function puedeVer(actor, t) {
  return actor.rol === 'agente' || (actor.rol === 'cliente' && t.contactoId === actor.id);
}

function soloAgente(actor) {
  if (actor.rol !== 'agente') throw new ErrorApi(403, 'Esta acción es solo para técnicos.');
}
function soloEquipo(t, actor) {
  soloAgente(actor);
  if (actor.equipo !== t.equipo) {
    throw new ErrorApi(403, `Este caso lo lleva ${etiquetaEquipo(t.equipo)}. Solo ese equipo puede hacer esto.`);
  }
}
function soloSuCaso(t, actor) {
  if (actor.rol !== 'cliente' || t.contactoId !== actor.id) throw new ErrorApi(403, 'Este caso no es tuyo.');
}
function debeEstarAbierto(t) {
  if (!ABIERTOS.has(t.estado)) throw new ErrorApi(409, `El caso ${t.id} ya está ${t.estado === 'cerrado' ? 'cerrado' : 'resuelto'}.`);
}

// ---- Piezas internas -------------------------------------------------------------------

function evento(t, tipo, actor, { texto = '', publico = false, datos = null, cuando = null } = {}) {
  const e = { id: 'ev' + (++db.seq.evento), cuando: cuando || iso(), tipo, actor, publico, texto, datos };
  t.eventos.push(e);
  t.actualizado = e.cuando;
  return e;
}

function publicar(t) {
  guardar();
  bus.emit('ticket', t);
}

const sync = trabajo => bus.emit('sync', trabajo);

const contratoDe = id => cfg.catalogo.contratos[id] || cfg.catalogo.contratos.estandar;

/** La prioridad la marca el contrato del cliente: cada contrato tiene su propia matriz impacto × urgencia. */
export function calcularPrioridad(impacto, urgencia, tipo, contrato) {
  let p = contratoDe(contrato).matrizPrioridad[impacto]?.[urgencia] || 'P3';
  if (tipo === 'seguridad' && p > 'P2') p = 'P2'; // un incidente de seguridad nunca es de prioridad baja
  return p;
}

/** Los plazos de respuesta y de resolución también dependen del contrato. */
export function calcularSla(creadoIso, prioridad, contrato, previo = null) {
  const s = contratoDe(contrato).sla[prioridad];
  const t0 = new Date(creadoIso).getTime();
  return {
    respuestaAntes: new Date(t0 + s.respuestaMin * 60000).toISOString(),
    resolucionAntes: new Date(t0 + s.resolucionMin * 60000).toISOString(),
    primeraRespuesta: previo ? previo.primeraRespuesta : null,
  };
}

function tramoActual(t) {
  return t.ruta[t.ruta.length - 1];
}

function asignarSiHaceFalta(t, actor) {
  if (t.tecnico === actor.id) return;
  const primero = !t.tecnico;
  t.tecnico = actor.id;
  if (t.estado === 'abierto') t.estado = 'en_curso';
  if (primero) evento(t, 'tomado', actor, { publico: true });
}

function marcarPrimeraRespuesta(t, cuando) {
  if (!t.sla.primeraRespuesta) t.sla.primeraRespuesta = cuando;
}

/** Todo el texto del caso: lo usan el buscador de la KB y las reglas por palabras clave. */
export function textoDelCaso(t) {
  const partes = [t.asunto, t.descripcion];
  for (const e of t.eventos) {
    if ((e.tipo === 'mensaje' || e.tipo === 'nota' || e.tipo === 'evidencia') && e.texto) partes.push(e.texto);
  }
  return partes.join('. ');
}

/** Deja constancia en el caso de que ya existe en la herramienta de ticketing. */
export function anotarSincronizacion(t) {
  evento(t, 'sync', SISTEMA, { texto: `Registrado en la herramienta de ticketing como ${t.externo.id}.`, datos: { externoId: t.externo.id } });
  publicar(t);
}

export function mensajeEscalado(destino) {
  if (destino.mensajeCliente) return destino.mensajeCliente;
  if (destino.nivel === 1) return 'Tu caso vuelve al CAU para dirigirlo al equipo adecuado. Conservamos todo el historial: no tendrás que repetir nada.';
  const d = nombreDeptoDistinto(destino.id);
  return `Hemos pasado tu caso al equipo de ${destino.nombre}${d ? ` (${d})` : ''}, especialistas de nivel ${destino.nivel}. ` +
    'Ya tienen todo lo que nos has contado y tus adjuntos: no tendrás que repetir nada.';
}

const VEREDICTOS = { aplicado: 'aplicado, sigue sin resolverse', no_aplica: 'no aplica' };

function resumenTraspaso(t, cls) {
  const cliente = cfg.idx.cliente.get(t.clienteId);
  const contacto = cfg.idx.contacto.get(t.contactoId);
  const canal = cfg.catalogo.canales.find(c => c.id === t.canal)?.nombre || t.canal;
  const lineas = [
    `Cliente: ${contacto.nombre} · ${cliente.nombre} (contrato ${cfg.catalogo.contratos[cliente.contrato]?.nombre || cliente.contrato}) · entró por ${canal === 'WhatsApp' ? canal : canal.toLowerCase()}`,
    `Síntoma: ${recortar(t.descripcion || t.asunto, 260)}`,
    `Clasificación: ${nombreServicio(cls.servicio)} · ${nombreTipo(cls.tipo)} · ${cls.prioridad}`,
  ];
  const probado = t.kb.revisiones.filter(r => r.veredicto === 'aplicado');
  if (probado.length) lineas.push('Ya probado: ' + probado.map(r => `${r.articuloId} ${cfg.idx.kb.get(r.articuloId)?.titulo || ''}`.trim()).join('; '));
  const notas = t.eventos.filter(e => e.tipo === 'nota' && e.texto).slice(-2);
  if (notas.length) lineas.push('Hallazgos: ' + notas.map(n => recortar(n.texto, 220)).join(' / '));
  if (t.evidencias.length) lineas.push(`Evidencias (${t.evidencias.length}): ` + t.evidencias.map(e => e.nombre).join(', '));
  return lineas.join('\n');
}

function sugerenciasKb(t, cls) {
  return buscarKb({ texto: textoDelCaso(t), servicio: cls.servicio, tipo: cls.tipo, audiencia: 'todas', max: 3 }).map(a => {
    const rev = t.kb.revisiones.find(r => r.articuloId === a.id) || null;
    return { ...a, revision: rev, clienteLoVio: t.kb.cliente.some(k => k.id === a.id) };
  });
}

function registrarRevision(t, actor, articuloId, veredicto) {
  const art = cfg.idx.kb.get(articuloId);
  t.kb.revisiones = t.kb.revisiones.filter(r => r.articuloId !== articuloId);
  t.kb.revisiones.push({ articuloId, veredicto, por: actor.id, equipo: actor.equipo, cuando: iso() });
  evento(t, 'kb_revision', actor, { datos: { articuloId, titulo: art.titulo, veredicto } });
}

// ---- Alta de casos -----------------------------------------------------------------------

/**
 * Abre un caso. Lo puede abrir el cliente (app, chat, vídeo), un canal conectado
 * (WhatsApp, correo) o un técnico del CAU en nombre del cliente (llamada).
 */
export function crearTicket(actor, d = {}) {
  const contacto = cfg.idx.contacto.get(actor.rol === 'cliente' ? actor.id : d.contactoId);
  if (!contacto) throw new ErrorApi(400, 'Indica para qué contacto del cliente es el caso.');
  const cliente = cfg.idx.cliente.get(contacto.clienteId);
  const descripcion = String(d.descripcion || '').trim();
  let asunto = String(d.asunto || '').trim();
  if (!descripcion && !asunto) throw new ErrorApi(400, 'Cuéntanos qué ocurre para poder abrir el caso.');
  if (!asunto) asunto = resumirAsunto(descripcion);

  const pista = clasificarTexto(asunto + '. ' + descripcion);
  const servicio = cfg.idx.servicio.has(d.servicio) ? d.servicio : (pista.servicio || 'puesto');
  const tipo = cfg.idx.tipo.has(d.tipo) ? d.tipo : (pista.tipo || 'averia');
  const impacto = cfg.catalogo.impactos.some(i => i.id === d.impacto) ? d.impacto : 'usuario';
  const urgencia = cfg.catalogo.urgencias.some(u => u.id === d.urgencia) ? d.urgencia : 'media';
  const canal = cfg.catalogo.canales.some(c => c.id === d.canal) ? d.canal : 'formulario';
  const creado = iso();
  const prioridad = calcularPrioridad(impacto, urgencia, tipo, cliente.contrato);

  const t = {
    id: 'CAS-' + (++db.seq.ticket),
    externo: null,
    clienteId: cliente.id, contactoId: contacto.id, canal,
    asunto, descripcion, servicio, tipo, impacto, urgencia, prioridad,
    clasificacionAuto: { servicio: !cfg.idx.servicio.has(d.servicio), tipo: !cfg.idx.tipo.has(d.tipo) },
    estado: 'abierto', equipo: 'cau', nivel: 1, tecnico: null,
    creado, actualizado: creado, resueltoEn: null, cerradoEn: null,
    sla: calcularSla(creado, prioridad, cliente.contrato),
    ruta: [{ equipo: 'cau', nivel: 1, desde: creado, hasta: null, motivo: '', por: null }],
    eventos: [], evidencias: [],
    kb: { cliente: [], revisiones: [] },
    resolucion: null, valoracion: null, video: null,
  };
  db.tickets.unshift(t);

  const porAgente = actor.rol === 'agente';
  evento(t, 'creado', actor, {
    publico: true, texto: descripcion || asunto, cuando: creado,
    datos: { canal, enNombreDe: porAgente || actor.rol === 'sistema' ? contacto.nombre : null, devolverLlamada: !!d.devolverLlamada },
  });

  const vistos = Array.isArray(d.kbVistos) ? d.kbVistos.filter(k => cfg.idx.kb.has(k?.id)) : [];
  if (vistos.length) {
    t.kb.cliente = vistos.map(k => ({ id: k.id, titulo: cfg.idx.kb.get(k.id).titulo }));
    evento(t, 'kb_cliente', SISTEMA, { publico: true, datos: { articulos: t.kb.cliente } });
  }
  if (porAgente && actor.equipo === 'cau') {
    // Quien atiende la llamada en el CAU se queda con el caso.
    t.tecnico = actor.id;
    t.estado = 'en_curso';
    t.sla.primeraRespuesta = creado;
  }
  sync({ op: 'crear', ticketId: t.id });
  publicar(t);
  return t;
}

// ---- Conversación, notas y evidencias ------------------------------------------------

export function agregarMensaje(t, actor, texto) {
  texto = String(texto || '').trim();
  if (!texto) throw new ErrorApi(400, 'El mensaje está vacío.');
  if (t.estado === 'cerrado') throw new ErrorApi(409, 'El caso está cerrado. Abre uno nuevo si vuelve a ocurrir.');
  if (actor.rol === 'cliente') soloSuCaso(t, actor);
  const e = evento(t, 'mensaje', actor, { publico: true, texto });
  if (actor.rol === 'agente') marcarPrimeraRespuesta(t, e.cuando);
  if (actor.rol === 'cliente' && t.estado === 'esperando_cliente') t.estado = 'en_curso';
  sync({ op: 'comentario', ticketId: t.id, texto, interno: false, autor: actor.nombre });
  publicar(t);
  return e;
}

export function agregarNota(t, actor, texto, { desdeTicketing = false } = {}) {
  texto = String(texto || '').trim();
  if (!texto) throw new ErrorApi(400, 'La nota está vacía.');
  if (!desdeTicketing) soloAgente(actor);
  const e = evento(t, 'nota', actor, { texto, datos: desdeTicketing ? { origen: 'ticketing' } : null });
  // Lo que llega de la herramienta de ticketing no se le devuelve: evita el eco.
  if (!desdeTicketing) sync({ op: 'comentario', ticketId: t.id, texto, interno: true, autor: actor.nombre });
  publicar(t);
  return e;
}

export function agregarEvidencia(t, actor, ev) {
  if (t.estado === 'cerrado') throw new ErrorApi(409, 'El caso está cerrado.');
  if (actor.rol === 'cliente') soloSuCaso(t, actor);
  const e = {
    id: ev.id, nombre: ev.nombre, mime: ev.mime, tamano: ev.tamano, url: ev.url,
    nota: String(ev.nota || '').trim(), origen: ev.origen || 'archivo',
    por: { rol: actor.rol, id: actor.id, nombre: actor.nombre, equipo: actor.equipo || null },
    cuando: iso(),
    // Lo que sube el cliente lo ve el cliente. Lo que sube un técnico (logs, capturas internas) es interno salvo que se indique.
    publico: actor.rol === 'cliente' || !!ev.publico,
  };
  t.evidencias.push(e);
  evento(t, 'evidencia', actor, {
    publico: e.publico, texto: e.nota, cuando: e.cuando,
    datos: { evidenciaId: e.id, nombre: e.nombre, mime: e.mime, url: e.url, origen: e.origen },
  });
  sync({ op: 'adjunto', ticketId: t.id, nombre: e.nombre, mime: e.mime, tamano: e.tamano, url: e.url, autor: actor.nombre });
  publicar(t);
  return e;
}

// ---- Trabajo del técnico -----------------------------------------------------------------

export function tomar(t, actor) {
  soloEquipo(t, actor);
  debeEstarAbierto(t);
  if (t.tecnico === actor.id) return t;
  const anterior = t.tecnico;
  t.tecnico = actor.id;
  if (t.estado === 'abierto') t.estado = 'en_curso';
  evento(t, 'tomado', actor, { publico: true, datos: anterior ? { relevaA: cfg.idx.agente.get(anterior)?.nombre } : null });
  sync({ op: 'actualizar', ticketId: t.id, motivo: `Asignado a ${actor.nombre}` });
  publicar(t);
  return t;
}

export function esperarCliente(t, actor, activa) {
  soloEquipo(t, actor);
  debeEstarAbierto(t);
  asignarSiHaceFalta(t, actor);
  const nuevo = activa ? 'esperando_cliente' : 'en_curso';
  if (t.estado === nuevo) return t;
  t.estado = nuevo;
  evento(t, 'espera', actor, { publico: true, datos: { activa: !!activa } });
  sync({ op: 'actualizar', ticketId: t.id, motivo: activa ? 'En espera del cliente' : 'Reanudado' });
  publicar(t);
  return t;
}

function aplicarClasificacion(t, actor, d) {
  const antes = { servicio: t.servicio, tipo: t.tipo, impacto: t.impacto, urgencia: t.urgencia, prioridad: t.prioridad };
  if (cfg.idx.servicio.has(d.servicio)) t.servicio = d.servicio;
  if (cfg.idx.tipo.has(d.tipo)) t.tipo = d.tipo;
  if (cfg.catalogo.impactos.some(i => i.id === d.impacto)) t.impacto = d.impacto;
  if (cfg.catalogo.urgencias.some(u => u.id === d.urgencia)) t.urgencia = d.urgencia;
  t.prioridad = calcularPrioridad(t.impacto, t.urgencia, t.tipo, cfg.idx.cliente.get(t.clienteId).contrato);
  const despues = { servicio: t.servicio, tipo: t.tipo, impacto: t.impacto, urgencia: t.urgencia, prioridad: t.prioridad };
  if (JSON.stringify(antes) === JSON.stringify(despues)) return false;
  if (antes.prioridad !== despues.prioridad) {
    t.sla = calcularSla(t.creado, t.prioridad, cfg.idx.cliente.get(t.clienteId).contrato, t.sla);
  }
  t.clasificacionAuto = { servicio: false, tipo: false };
  evento(t, 'clasificado', actor, { texto: String(d.motivo || '').trim(), datos: { antes, despues } });
  return true;
}

/** Reclasificar: cuando el técnico descubre qué es en realidad el caso. */
export function clasificar(t, actor, d = {}) {
  soloEquipo(t, actor);
  debeEstarAbierto(t);
  if (aplicarClasificacion(t, actor, d)) {
    sync({ op: 'actualizar', ticketId: t.id, motivo: 'Reclasificado' });
    publicar(t);
  }
  return t;
}

/** El técnico deja constancia de qué ha hecho con un artículo sugerido, o se lo envía al cliente. */
export function revisarKb(t, actor, articuloId, veredicto) {
  soloAgente(actor);
  debeEstarAbierto(t);
  const art = cfg.idx.kb.get(articuloId);
  if (!art) throw new ErrorApi(404, 'Ese artículo no existe.');
  if (veredicto === 'enviado') {
    if (art.audiencia !== 'cliente') throw new ErrorApi(400, 'Ese artículo es de uso interno: no se puede enviar al cliente.');
    const e = evento(t, 'kb_enviado', actor, { publico: true, datos: { articuloId, titulo: art.titulo } });
    marcarPrimeraRespuesta(t, e.cuando);
    sync({ op: 'comentario', ticketId: t.id, texto: `Enviado al cliente el artículo ${articuloId}: ${art.titulo}`, interno: false, autor: actor.nombre });
  } else if (VEREDICTOS[veredicto]) {
    registrarRevision(t, actor, articuloId, veredicto);
  } else {
    throw new ErrorApi(400, 'Veredicto no válido.');
  }
  publicar(t);
  return t;
}

/**
 * Lo que la app propone antes de escalar: artículos de la KB que podrían resolver el caso
 * y el destino que marcan las reglas. `o` permite simular otra clasificación sin guardarla.
 */
export function propuesta(t, o = {}) {
  const servicio = cfg.idx.servicio.has(o.servicio) ? o.servicio : t.servicio;
  const tipo = cfg.idx.tipo.has(o.tipo) ? o.tipo : t.tipo;
  const cliente = cfg.idx.cliente.get(t.clienteId);
  const prioridad = calcularPrioridad(t.impacto, t.urgencia, tipo, cliente.contrato);
  const cls = { servicio, tipo, prioridad };
  const kb = sugerenciasKb(t, cls);
  const { principal, alternativas } = proponerDestino({
    nivel: t.nivel, equipo: t.equipo, servicio, tipo, prioridad,
    cliente: t.clienteId, contrato: cliente.contrato, texto: textoDelCaso(t),
    probados: t.kb.revisiones.filter(r => r.veredicto === 'aplicado').map(r => r.articuloId),
  });
  const destinos = cfg.org.equipos.filter(e => e.id !== t.equipo).map(e => ({
    id: e.id, nombre: e.nombre, nivel: e.nivel, departamento: e.departamento, etiqueta: etiquetaEquipo(e.id),
    propuesto: principal?.destino === e.id,
    alternativa: alternativas.some(a => a.destino === e.id),
    mensajeCliente: mensajeEscalado(e),
  }));
  return {
    clasificacion: cls,
    kb, kbPendientes: kb.filter(k => !k.revision).length,
    regla: principal, alternativas, destinos,
    resumen: resumenTraspaso(t, cls),
  };
}

/**
 * Escala el caso a otro equipo, desde cualquier nivel. Registra quién, a quién y por qué,
 * y si el técnico ha corregido el destino que proponían las reglas.
 */
export function escalar(t, actor, d = {}) {
  soloEquipo(t, actor);
  debeEstarAbierto(t);
  const motivo = String(d.motivo || '').trim();
  if (motivo.length < 5) throw new ErrorApi(400, 'Indica el motivo del escalado: el siguiente equipo lo necesita.');
  const destino = cfg.idx.equipo.get(d.destino);
  if (!destino || destino.id === t.equipo) throw new ErrorApi(400, 'Elige un equipo de destino distinto del actual.');

  // Validar todo antes de tocar el caso: la propuesta se calcula con la clasificación que quedará.
  const rc = d.reclasificar || {};
  const p = propuesta(t, { servicio: rc.servicio, tipo: rc.tipo });
  // Devolver el caso a un nivel inferior (normalmente al CAU, para que lo redirija) no es escalar:
  // no exige revisar la KB ni cuenta como corrección de las reglas.
  const devolucion = destino.nivel < t.nivel;
  const pendientes = devolucion ? [] : p.kb.filter(k => !k.revision);
  if (pendientes.length && !d.kbNingunoAplica) {
    throw new ErrorApi(409, 'Antes de escalar, revisa los artículos de la base de conocimiento que podrían resolver el caso.',
      { kbPendientes: pendientes.map(k => k.id) });
  }
  const corregida = !devolucion && !!p.regla && p.regla.destino !== destino.id;
  const motivoCorreccion = String(d.motivoCorreccion || '').trim();
  if (corregida && motivoCorreccion.length < 5) {
    throw new ErrorApi(400, 'Has cambiado el destino que proponían las reglas: explica por qué, así las reglas pueden mejorar.');
  }

  aplicarClasificacion(t, actor, { servicio: rc.servicio, tipo: rc.tipo, motivo: rc.motivo || motivo });
  for (const k of pendientes) registrarRevision(t, actor, k.id, 'no_aplica');
  if (!t.tecnico) asignarSiHaceFalta(t, actor);

  const cuando = iso();
  const de = { equipo: t.equipo, nivel: t.nivel };
  const tramo = tramoActual(t);
  tramo.hasta = cuando;
  t.ruta.push({ equipo: destino.id, nivel: destino.nivel, desde: cuando, hasta: null, motivo, por: actor.id });
  t.equipo = destino.id;
  t.nivel = destino.nivel;
  t.tecnico = null;
  t.estado = 'abierto';

  const mensajeCliente = String(d.mensajeCliente || '').trim() || mensajeEscalado(destino);
  evento(t, 'escalado', actor, {
    publico: true, texto: motivo, cuando,
    datos: {
      de, a: { equipo: destino.id, nivel: destino.nivel },
      regla: p.regla && !devolucion ? { id: p.regla.reglaId, nombre: p.regla.nombre, destino: p.regla.destino, motivos: p.regla.motivos } : null,
      corregida, motivoCorreccion: corregida ? motivoCorreccion : '', devolucion,
      clasificacion: { servicio: t.servicio, tipo: t.tipo },
      resumen: String(d.resumen || '').trim() || resumenTraspaso(t, { servicio: t.servicio, tipo: t.tipo, prioridad: t.prioridad }),
      kb: t.kb.revisiones.map(r => ({ articuloId: r.articuloId, veredicto: r.veredicto })),
      evidencias: t.evidencias.length,
      mensajeCliente,
    },
  });
  // Cliente con técnico dedicado: si está en el equipo de destino, el caso le llega ya asignado.
  const dedicado = cfg.idx.agente.get(cfg.idx.cliente.get(t.clienteId).tecnicoDedicado);
  if (dedicado && dedicado.equipo === destino.id) {
    t.tecnico = dedicado.id;
    t.estado = 'en_curso';
    evento(t, 'tomado', { rol: 'agente', id: dedicado.id, nombre: dedicado.nombre, equipo: dedicado.equipo }, { publico: true, datos: { dedicado: true } });
  }
  sync({ op: 'actualizar', ticketId: t.id, motivo: `${devolucion ? 'Devuelto' : 'Escalado'} a ${etiquetaEquipo(destino.id)}` });
  sync({
    op: 'comentario', ticketId: t.id, interno: true, autor: actor.nombre,
    texto: `${devolucion ? 'Devuelto' : 'Escalado'} de ${etiquetaEquipo(de.equipo)} a ${etiquetaEquipo(destino.id)}. Motivo: ${motivo}` +
      (corregida ? ` (las reglas proponían ${etiquetaEquipo(p.regla.destino)}: ${motivoCorreccion})` : ''),
  });
  publicar(t);
  return t;
}

export function resolver(t, actor, d = {}) {
  soloEquipo(t, actor);
  debeEstarAbierto(t);
  const solucion = String(d.solucion || '').trim();
  if (solucion.length < 5) throw new ErrorApi(400, 'Describe la solución: queda en el historial y alimenta la base de conocimiento.');
  asignarSiHaceFalta(t, actor);
  const cuando = iso();
  const art = cfg.idx.kb.get(d.articuloId) || null;
  const codigo = cfg.catalogo.codigosCierre.some(c => c.id === d.codigo) ? d.codigo : (art ? 'kb' : 'otros');
  t.estado = 'resuelto';
  t.resueltoEn = cuando;
  tramoActual(t).hasta = cuando;
  t.resolucion = { por: actor.id, equipo: t.equipo, nivel: t.nivel, solucion, codigo, articuloId: art ? art.id : null, cuando };
  marcarPrimeraRespuesta(t, cuando);
  evento(t, 'resuelto', actor, {
    publico: true, texto: String(d.mensajeCliente || '').trim() || solucion, cuando,
    datos: { solucion, codigo, articuloId: art ? art.id : null, articuloTitulo: art ? art.titulo : null },
  });
  sync({ op: 'actualizar', ticketId: t.id, motivo: 'Resuelto' });
  publicar(t);
  return t;
}

// ---- Cierre por parte del cliente ---------------------------------------------------------

export function confirmar(t, actor, d = {}) {
  soloSuCaso(t, actor);
  if (t.estado !== 'resuelto') throw new ErrorApi(409, 'Este caso todavía no está resuelto.');
  const puntuacion = Math.max(1, Math.min(5, Math.round(Number(d.puntuacion) || 5)));
  const cuando = iso();
  t.estado = 'cerrado';
  t.cerradoEn = cuando;
  t.valoracion = { puntuacion, comentario: String(d.comentario || '').trim(), cuando };
  evento(t, 'cerrado', actor, { publico: true, texto: t.valoracion.comentario, cuando, datos: { puntuacion } });
  sync({ op: 'actualizar', ticketId: t.id, motivo: `Cerrado por el cliente (${puntuacion}/5)` });
  publicar(t);
  return t;
}

export function reabrir(t, actor, d = {}) {
  soloSuCaso(t, actor);
  if (t.estado !== 'resuelto') throw new ErrorApi(409, 'Solo se puede reabrir un caso resuelto y aún sin cerrar.');
  const motivo = String(d.motivo || '').trim() || 'El problema continúa.';
  const cuando = iso();
  const tecnico = t.resolucion && cfg.idx.agente.get(t.resolucion.por)?.equipo === t.equipo ? t.resolucion.por : null;
  t.estado = tecnico ? 'en_curso' : 'abierto';
  t.tecnico = tecnico;
  t.resueltoEn = null;
  t.resolucion = null;
  t.ruta.push({ equipo: t.equipo, nivel: t.nivel, desde: cuando, hasta: null, motivo: 'Reabierto por el cliente: ' + motivo, por: null });
  evento(t, 'reabierto', actor, { publico: true, texto: motivo, cuando });
  sync({ op: 'actualizar', ticketId: t.id, motivo: 'Reabierto por el cliente' });
  publicar(t);
  return t;
}

// ---- Videoasistencia (el registro en el caso; la señalización está en video.js) ----------

export function registrarVideo(t, actor, fase, extra = {}) {
  const cuando = iso();
  if (fase === 'inicio') t.video = { estado: 'en_curso', desde: cuando };
  else t.video = null;
  evento(t, 'video', actor, { publico: true, cuando, datos: { fase, ...extra } });
  if (fase === 'inicio' && actor.rol === 'agente') marcarPrimeraRespuesta(t, cuando);
  if (fase !== 'llamando') {
    const textos = {
      inicio: 'Videoasistencia iniciada con el cliente.',
      fin: `Videoasistencia finalizada${extra.duracionSeg ? ` (${Math.max(1, Math.round(extra.duracionSeg / 60))} min)` : ''}.`,
      sin_respuesta: 'Videollamada sin respuesta.',
      rechazada: 'Videollamada rechazada.',
    };
    sync({ op: 'comentario', ticketId: t.id, interno: true, autor: actor.nombre, texto: textos[fase] || 'Videoasistencia.' });
  }
  publicar(t);
}

// ---- Vistas ---------------------------------------------------------------------------------

/** Flujo del reto que ha seguido el caso: A (CAU), B (N2 de SG), C (N2 de otro departamento), D (llega a N3). */
export function flujoDe(t) {
  if (t.ruta.some(r => r.nivel >= 3)) return 'D';
  const n2 = t.ruta.filter(r => r.nivel === 2).map(r => cfg.idx.equipo.get(r.equipo)?.departamento);
  if (!n2.length) return 'A';
  return n2.some(d => d !== 'sg') ? 'C' : 'B';
}

/** El caso completo, para técnicos. */
export function vistaAgente(t) {
  return { ...t, flujo: flujoDe(t) };
}

/** ¿Ve el cliente el nombre del técnico? Se decide en config/organizacion.json (vistaCliente.nombreTecnico). */
const verNombreTecnico = () => !!(cfg.org.vistaCliente && cfg.org.vistaCliente.nombreTecnico);

function actorPublico(a) {
  if (!a) return null;
  if (a.rol === 'agente') {
    const equipo = cfg.idx.equipo.get(a.equipo)?.nombre || '';
    const nombre = verNombreTecnico() ? nombrePila(a.nombre) : '';
    return { rol: 'agente', nombre, equipo, etiqueta: nombre ? `${nombre} · ${equipo}` : equipo };
  }
  if (a.rol === 'cliente') return { rol: 'cliente', id: a.id, nombre: a.nombre, etiqueta: a.nombre };
  return { rol: 'sistema', nombre: a.nombre, etiqueta: a.nombre };
}

function equipoPublico(id) {
  const e = cfg.idx.equipo.get(id);
  return { id: e.id, nombre: e.nombre, nivel: e.nivel, departamento: nombreDeptoDistinto(e.id) };
}

function eventoPublico(e) {
  const base = { id: e.id, cuando: e.cuando, tipo: e.tipo, actor: actorPublico(e.actor), texto: e.texto, datos: null };
  const d = e.datos || {};
  switch (e.tipo) {
    case 'creado': base.datos = { canal: d.canal, enNombreDe: d.enNombreDe, devolverLlamada: d.devolverLlamada }; break;
    case 'escalado':
      // El motivo interno no sale: el cliente ve el mensaje pensado para él.
      base.texto = d.mensajeCliente || '';
      base.datos = { de: equipoPublico(d.de.equipo), a: equipoPublico(d.a.equipo), devolucion: !!d.devolucion };
      break;
    case 'resuelto': base.datos = { equipo: equipoPublico(e.actor.equipo).nombre }; break;
    case 'evidencia': base.datos = { evidenciaId: d.evidenciaId, nombre: d.nombre, mime: d.mime, url: d.url, origen: d.origen }; break;
    case 'kb_enviado': base.datos = { articuloId: d.articuloId, titulo: d.titulo }; break;
    case 'kb_cliente': base.datos = { articulos: d.articulos }; break;
    case 'video': base.datos = { fase: d.fase, duracionSeg: d.duracionSeg || 0 }; break;
    case 'cerrado': base.datos = { puntuacion: d.puntuacion }; break;
    case 'espera': base.datos = { activa: d.activa }; break;
    case 'tomado': base.datos = { dedicado: !!d.dedicado }; break;
    default: break;
  }
  return base;
}

/** Lo que ve el cliente: estado, quién lo lleva y los pasos públicos. Nunca notas internas ni motivos internos. */
export function vistaPublica(t) {
  return {
    id: t.id, asunto: t.asunto, descripcion: t.descripcion, canal: t.canal,
    servicio: t.servicio, tipo: t.tipo, prioridad: t.prioridad, impacto: t.impacto, urgencia: t.urgencia,
    clienteId: t.clienteId, contactoId: t.contactoId,
    estado: t.estado,
    equipo: equipoPublico(t.equipo),
    tecnico: t.tecnico && verNombreTecnico() ? nombrePila(cfg.idx.agente.get(t.tecnico)?.nombre) : null,
    asignado: !!t.tecnico,
    creado: t.creado, actualizado: t.actualizado, resueltoEn: t.resueltoEn, cerradoEn: t.cerradoEn,
    sla: { ...t.sla },
    ruta: t.ruta.map(r => ({ ...equipoPublico(r.equipo), desde: r.desde, hasta: r.hasta })),
    eventos: t.eventos.filter(e => e.publico).map(eventoPublico),
    evidencias: t.evidencias.filter(e => e.publico).map(e => ({
      id: e.id, nombre: e.nombre, mime: e.mime, tamano: e.tamano, url: e.url, nota: e.nota, cuando: e.cuando,
      mia: e.por.rol === 'cliente', por: e.por.rol === 'cliente' ? e.por.nombre : actorPublico(e.por).etiqueta,
    })),
    resolucion: t.resolucion ? { cuando: t.resolucion.cuando, equipo: equipoPublico(t.resolucion.equipo).nombre } : null,
    valoracion: t.valoracion,
    video: t.video,
  };
}
