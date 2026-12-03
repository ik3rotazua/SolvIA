// Señalización de la videoasistencia (WebRTC). El vídeo y el audio viajan directamente
// entre los dos navegadores; el servidor solo presenta a las dos partes: quién llama,
// quién acepta y el intercambio de ofertas y candidatos.
import { cfg, etiquetaEquipo, nombreDeptoDistinto } from './datos.js';
import { ErrorApi, registrarVideo } from './dominio.js';
import { difundir, enviarAPeer, alDesconectar } from './vivo.js';

// ticketId → { estado, llamante:{actor, peer}, receptor:{actor, peer}|null, inicio, temporizador }
const salas = new Map();
const ESPERA_MS = 45000;

/**
 * Cómo se presenta una parte a la otra en la pantalla de llamada. Al cliente se le enseña el
 * equipo, no el nombre del técnico, salvo que la configuración diga otra cosa.
 */
function tarjeta(parte, paraCliente = false) {
  const a = parte.actor;
  if (a.rol !== 'agente') return { rol: a.rol, nombre: a.nombre, peer: parte.peer, equipo: cfg.idx.cliente.get(a.clienteId)?.nombre || '' };
  if (paraCliente && !(cfg.org.vistaCliente && cfg.org.vistaCliente.nombreTecnico)) {
    const e = cfg.idx.equipo.get(a.equipo);
    const d = e.nivel === 1 ? 'Primer nivel de atención' : [nombreDeptoDistinto(e.id), 'nivel ' + e.nivel].filter(Boolean).join(' · ');
    return { rol: 'agente', nombre: e.nombre, peer: parte.peer, equipo: d };
  }
  return { rol: 'agente', nombre: a.nombre, peer: parte.peer, equipo: etiquetaEquipo(a.equipo) };
}

function terminar(t, sala, actor, fase) {
  clearTimeout(sala.temporizador);
  salas.delete(t.id);
  const duracionSeg = sala.inicio ? Math.round((Date.now() - sala.inicio) / 1000) : 0;
  registrarVideo(t, actor, fase, { duracionSeg });
}

export function llamar(t, actor, peer) {
  if (!peer) throw new ErrorApi(400, 'Falta el identificador de la pantalla que llama.');
  if (['resuelto', 'cerrado'].includes(t.estado)) throw new ErrorApi(409, 'El caso ya está resuelto.');
  if (salas.has(t.id)) throw new ErrorApi(409, 'Ya hay una videollamada en marcha en este caso.');
  const sala = { estado: 'llamando', llamante: { actor, peer }, receptor: null, inicio: null, temporizador: null };
  salas.set(t.id, sala);

  const aviso = { t: 'video', accion: 'llamando', ticketId: t.id, asunto: t.asunto, de: tarjeta(sala.llamante, actor.rol === 'agente') };
  let destinatarios;
  if (actor.rol === 'agente') {
    destinatarios = difundir(c => (c.rol === 'cliente' && c.id === t.contactoId ? aviso : null));
  } else {
    // Suena al técnico que lleva el caso; si aún no lo lleva nadie (o no está conectado), a todo su equipo.
    destinatarios = difundir(c => (c.rol === 'agente' && (t.tecnico ? c.id === t.tecnico : c.equipo === t.equipo) ? aviso : null));
    if (!destinatarios && t.tecnico) destinatarios = difundir(c => (c.rol === 'agente' && c.equipo === t.equipo ? aviso : null));
  }
  sala.temporizador = setTimeout(() => {
    if (salas.get(t.id) !== sala || sala.estado !== 'llamando') return;
    enviarAPeer(peer, { t: 'video', accion: 'sin_respuesta', ticketId: t.id });
    difundir(c => (c.peer !== peer ? { t: 'video', accion: 'cancelada', ticketId: t.id } : null));
    terminar(t, sala, actor, 'sin_respuesta');
  }, ESPERA_MS);
  return { destinatarios };
}

export function responder(t, actor, peer, aceptar) {
  const sala = salas.get(t.id);
  if (!sala || sala.estado !== 'llamando') throw new ErrorApi(409, 'Esa llamada ya no está sonando.');
  if (sala.llamante.peer === peer) throw new ErrorApi(400, 'No puedes responder a tu propia llamada.');
  clearTimeout(sala.temporizador);
  // El resto de pantallas que estaban sonando dejan de hacerlo.
  difundir(c => (c.peer !== peer && c.peer !== sala.llamante.peer ? { t: 'video', accion: 'cancelada', ticketId: t.id } : null));
  if (!aceptar) {
    enviarAPeer(sala.llamante.peer, { t: 'video', accion: 'rechazada', ticketId: t.id });
    terminar(t, sala, actor, 'rechazada');
    return { ok: true };
  }
  sala.estado = 'en_curso';
  sala.receptor = { actor, peer };
  sala.inicio = Date.now();
  enviarAPeer(sala.llamante.peer, { t: 'video', accion: 'aceptada', ticketId: t.id, de: tarjeta(sala.receptor, sala.llamante.actor.rol === 'cliente') });
  const tecnico = sala.llamante.actor.rol === 'agente' ? sala.llamante.actor : actor;
  registrarVideo(t, tecnico, 'inicio', {});
  return { ok: true, con: tarjeta(sala.llamante, actor.rol === 'cliente') };
}

export function senal(t, peer, datos) {
  const sala = salas.get(t.id);
  if (!sala || sala.estado !== 'en_curso') return { ok: false };
  const otro = sala.llamante.peer === peer ? sala.receptor : sala.receptor.peer === peer ? sala.llamante : null;
  if (!otro) throw new ErrorApi(403, 'No participas en esta videollamada.');
  enviarAPeer(otro.peer, { t: 'video', accion: 'senal', ticketId: t.id, datos });
  return { ok: true };
}

export function colgar(t, actor, peer) {
  const sala = salas.get(t.id);
  if (!sala) return { ok: true };
  if (sala.estado === 'llamando') {
    clearTimeout(sala.temporizador);
    salas.delete(t.id);
    difundir(c => (c.peer !== peer ? { t: 'video', accion: 'cancelada', ticketId: t.id } : null));
    return { ok: true };
  }
  const otro = sala.llamante.peer === peer ? sala.receptor : sala.llamante;
  enviarAPeer(otro.peer, { t: 'video', accion: 'colgada', ticketId: t.id });
  terminar(t, sala, actor, 'fin');
  return { ok: true };
}

/** Si una de las dos pantallas se cierra en mitad de la llamada, se cuelga por ella. */
export function prepararVideo(buscarTicket) {
  alDesconectar(c => {
    if (!c.peer) return;
    for (const [ticketId, sala] of salas) {
      const parte = sala.llamante.peer === c.peer ? sala.llamante : sala.receptor?.peer === c.peer ? sala.receptor : null;
      if (!parte) continue;
      try { colgar(buscarTicket(ticketId), parte.actor, c.peer); } catch { salas.delete(ticketId); }
    }
  });
}

/** Al reiniciar la demo se olvidan las llamadas en marcha. */
export function vaciarSalas() {
  for (const sala of salas.values()) clearTimeout(sala.temporizador);
  salas.clear();
}
