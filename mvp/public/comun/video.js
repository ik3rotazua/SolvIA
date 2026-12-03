// Videoasistencia bidireccional con WebRTC. El vídeo y el audio van de navegador a navegador;
// el servidor solo hace de presentador (quién llama, quién acepta, ofertas y candidatos).
//
// Si no hay cámara (o el navegador no la concede) se usa una cámara simulada para que la
// llamada funcione igualmente: imprescindible en una demo con dos pantallas en un mismo equipo.
import { h, icono, api, PEER, aviso, avisoError, CFG, iniciales, yo } from './nucleo.js';

const ESPERA_CAMARA_MS = 20000;

/** Cámara simulada: un lienzo animado. Con `escena` (URL de una imagen) simula que se enfoca algo. */
function camaraSimulada(nombre, escena) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 480;
  const g = c.getContext('2d');
  let img = null, n = 0;
  if (escena) {
    const i = new Image();
    i.onload = () => { img = i; };
    i.src = escena;
  }
  const pinta = () => {
    n++;
    const t = n / 10;
    if (img) {
      // Ligero vaivén, como una mano sujetando el móvil.
      const zoom = 1.25 + Math.sin(t / 3) * 0.05;
      const w = c.width * zoom, hh = w * (img.height / img.width);
      g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, (c.width - w) / 2 + Math.sin(t / 2) * 9, (c.height - hh) * 0.28 + Math.cos(t / 2.6) * 7, w, hh);
    } else {
      const gr = g.createLinearGradient(0, 0, c.width, c.height);
      gr.addColorStop(0, `hsl(${(t * 6) % 360} 45% 30%)`);
      gr.addColorStop(1, `hsl(${(t * 6 + 70) % 360} 50% 18%)`);
      g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(255,255,255,.14)';
      g.beginPath(); g.arc(320, 215 + Math.sin(t / 2) * 4, 86, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '600 64px "Segoe UI", sans-serif';
      g.fillText(iniciales(nombre), 320, 218 + Math.sin(t / 2) * 4);
      g.font = '600 26px "Segoe UI", sans-serif';
      g.fillText(nombre, 320, 350);
    }
    g.fillStyle = 'rgba(0,0,0,.55)';
    g.fillRect(0, c.height - 34, c.width, 34);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = '15px "Segoe UI", sans-serif';
    g.fillText('Cámara simulada · ' + new Date().toLocaleTimeString('es-ES'), 12, c.height - 17);
  };
  pinta();
  const reloj = setInterval(pinta, 100);
  const flujo = c.captureStream(10);
  flujo.detener = () => clearInterval(reloj);
  return flujo;
}

/**
 * Crea el controlador de videollamadas de una pantalla.
 *   contenedor  dónde se dibuja la capa de vídeo
 *   movil       true en la app del cliente (ocupa toda la pantalla del móvil)
 *   alCapturar  (blob, ticketId) → guarda un fotograma como evidencia (solo consola técnica)
 *   escena      imagen que «enfoca» la cámara simulada (solo demo)
 *   simular     fuerza la cámara simulada
 */
export function crearVideollamada({ contenedor, movil = false, alCapturar = null, escena = null, simular = false, alCambiar = null }) {
  let E = nuevo();
  let capa = null, cab = null, sobre = null, botones = null, vRemoto = null, vLocal = null, reloj = null;
  const difusion = 'BroadcastChannel' in window ? new BroadcastChannel('ia-video') : null;
  if (difusion) {
    difusion.onmessage = ev => {
      const m = ev.data || {};
      if (m.tipo !== 'presente' || m.peer === PEER || E.fase !== 'en_curso' || m.ticketId !== E.ticketId) return;
      if (!E.mismoEquipo) {
        // Las dos pantallas están en este navegador: se silencia la reproducción para evitar acoples.
        E.mismoEquipo = true;
        if (vRemoto) vRemoto.muted = true;
        difusion.postMessage({ tipo: 'presente', peer: PEER, ticketId: E.ticketId });
        pintar();
      }
    };
  }

  function nuevo() {
    return { fase: 'libre', ticketId: null, asunto: '', otro: null, pc: null, local: null, mediosP: null, real: true, frontal: true,
      pendientes: [], cola: Promise.resolve(), micro: true, camara: true, pantalla: null, desde: 0, conectado: false, mismoEquipo: false, destinatarios: null, grande: false };
  }

  const ruta = accion => `/api/tickets/${E.ticketId}/video/${accion}`;
  const cambio = () => { if (alCambiar) alCambiar(E.fase, E.ticketId); };

  // ---- Medios ----
  function medios() {
    if (!E.mediosP) E.mediosP = obtenerMedios();
    return E.mediosP;
  }
  async function obtenerMedios() {
    let flujo = null;
    const md = navigator.mediaDevices;
    if (!simular && md && md.getUserMedia) {
      const pedir = restricciones => Promise.race([
        md.getUserMedia(restricciones),
        new Promise((_, ko) => setTimeout(() => ko(new Error('sin respuesta')), ESPERA_CAMARA_MS)),
      ]);
      try {
        flujo = await pedir({ video: { facingMode: E.frontal ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
      } catch {
        try { flujo = await pedir({ video: true, audio: false }); } catch { flujo = null; }
      }
    }
    E.real = !!flujo;
    if (!flujo) {
      const quien = yo().rol === 'cliente' ? CFG.idx.contacto.get(yo().id) : CFG.idx.agente.get(yo().id);
      flujo = camaraSimulada(quien ? quien.nombre : 'Cámara', escena);
    }
    E.local = flujo;
    if (vLocal) { vLocal.srcObject = flujo; vLocal.classList.toggle('espejo', E.real && E.frontal); }
    return flujo;
  }

  // ---- Conexión ----
  function crearPc() {
    const pc = new RTCPeerConnection({ iceServers: (CFG.video && CFG.video.iceServers) || [] });
    for (const pista of E.local.getTracks()) pc.addTrack(pista, E.local);
    pc.ontrack = ev => {
      if (vRemoto && vRemoto.srcObject !== ev.streams[0]) {
        vRemoto.srcObject = ev.streams[0];
        vRemoto.play().catch(() => { /* el navegador exige un gesto: el vídeo arranca al tocar */ });
      }
    };
    pc.onicecandidate = ev => { if (ev.candidate) senal({ candidato: ev.candidate.toJSON() }); };
    pc.onconnectionstatechange = () => {
      if (pc !== E.pc) return;
      if (pc.connectionState === 'connected') { E.conectado = true; pintar(); }
      if (pc.connectionState === 'failed') { aviso('Se ha perdido la conexión de vídeo.', { tipo: 'error' }); colgar(); }
    };
    E.pc = pc;
    return pc;
  }

  function senal(datos) {
    if (!E.ticketId) return;
    api(ruta('senal'), { metodo: 'POST', cuerpo: { peer: PEER, datos } }).catch(() => { /* la otra parte ya colgó */ });
  }

  async function procesarSenal(d) {
    const pc = E.pc;
    if (!pc) return;
    if (d.sdp) {
      await pc.setRemoteDescription(d.sdp);
      for (const c of E.pendientes.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (d.sdp.type === 'offer') {
        await pc.setLocalDescription(await pc.createAnswer());
        senal({ sdp: pc.localDescription.toJSON() });
      }
    } else if (d.candidato) {
      if (pc.remoteDescription) await pc.addIceCandidate(d.candidato).catch(() => {});
      else E.pendientes.push(d.candidato);
    }
  }

  function enCurso() {
    E.fase = 'en_curso';
    E.desde = Date.now();
    clearInterval(reloj);
    reloj = setInterval(pintarCabecera, 1000);
    if (difusion) difusion.postMessage({ tipo: 'presente', peer: PEER, ticketId: E.ticketId });
    pintar();
    cambio();
  }

  // ---- Acciones ----
  async function llamar(ticketId, { asunto = '', a = '' } = {}) {
    if (E.fase !== 'libre') { aviso('Ya hay una videollamada en marcha.'); return; }
    E = nuevo();
    E.fase = 'llamando'; E.ticketId = ticketId; E.asunto = asunto; E.otro = { nombre: a, equipo: '' };
    montar(); pintar(); cambio();
    await medios();
    if (E.fase !== 'llamando') return;
    try {
      const r = await api(ruta('llamar'), { metodo: 'POST', cuerpo: { peer: PEER } });
      E.destinatarios = r.destinatarios;
      pintar();
    } catch (e) { avisoError(e); limpiar(); }
  }

  async function alAceptar(de) {
    E.otro = de;
    await medios();
    if (E.fase !== 'llamando') return;
    const pc = crearPc();
    // La oferta siempre lleva audio y vídeo, aunque esta parte no tenga micrófono, para poder recibirlos.
    for (const tipo of ['audio', 'video']) {
      if (!E.local.getTracks().some(t => t.kind === tipo)) pc.addTransceiver(tipo, { direction: 'recvonly' });
    }
    enCurso();
    await pc.setLocalDescription(await pc.createOffer());
    senal({ sdp: pc.localDescription.toJSON() });
  }

  async function aceptar() {
    if (E.fase !== 'sonando') return;
    E.fase = 'conectando';
    pintar();
    await medios();
    if (E.fase !== 'conectando') return;
    crearPc();
    try {
      await api(ruta('responder'), { metodo: 'POST', cuerpo: { peer: PEER, aceptar: true } });
      enCurso();
    } catch (e) { avisoError(e); limpiar(); }
  }

  function rechazar() {
    if (E.fase !== 'sonando') return;
    api(ruta('responder'), { metodo: 'POST', cuerpo: { peer: PEER, aceptar: false } }).catch(() => {});
    limpiar();
  }

  function colgar() {
    if (E.fase === 'libre') return;
    if (E.fase === 'sonando') { rechazar(); return; }
    api(ruta('colgar'), { metodo: 'POST', cuerpo: { peer: PEER } }).catch(() => {});
    limpiar();
  }

  function limpiar() {
    clearInterval(reloj);
    if (E.pc) { try { E.pc.close(); } catch { /* ya cerrada */ } }
    for (const f of [E.local, E.pantalla]) {
      if (!f) continue;
      f.getTracks().forEach(t => t.stop());
      if (f.detener) f.detener();
    }
    if (capa) capa.remove();
    capa = cab = sobre = botones = vRemoto = vLocal = null;
    E = nuevo();
    cambio();
  }

  function alternar(tipo) {
    const clave = tipo === 'audio' ? 'micro' : 'camara';
    E[clave] = !E[clave];
    if (E.local) E.local.getTracks().filter(t => t.kind === tipo).forEach(t => { t.enabled = E[clave]; });
    pintarBotones();
  }

  const emisorVideo = () => E.pc && E.pc.getSenders().find(s => s.track && s.track.kind === 'video');

  async function compartirPantalla() {
    const emisor = emisorVideo();
    if (!emisor) return;
    if (E.pantalla) {
      const camara = E.local.getVideoTracks()[0];
      if (camara) await emisor.replaceTrack(camara);
      E.pantalla.getTracks().forEach(t => t.stop());
      E.pantalla = null;
      vLocal.srcObject = E.local;
    } else {
      let flujo;
      try { flujo = await navigator.mediaDevices.getDisplayMedia({ video: true }); } catch { return; }
      const pista = flujo.getVideoTracks()[0];
      await emisor.replaceTrack(pista);
      pista.onended = () => { if (E.pantalla === flujo) compartirPantalla(); };
      E.pantalla = flujo;
      vLocal.srcObject = flujo;
    }
    pintarBotones();
  }

  async function girarCamara() {
    const emisor = emisorVideo();
    if (!emisor || !E.real) return;
    try {
      const nuevoFlujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: E.frontal ? 'environment' : 'user' } });
      const pista = nuevoFlujo.getVideoTracks()[0];
      await emisor.replaceTrack(pista);
      E.local.getVideoTracks().forEach(t => { t.stop(); E.local.removeTrack(t); });
      E.local.addTrack(pista);
      E.frontal = !E.frontal;
      vLocal.srcObject = E.local;
      vLocal.classList.toggle('espejo', E.frontal);
    } catch { aviso('No se pudo cambiar de cámara.'); }
  }

  async function capturar() {
    if (!alCapturar || !vRemoto || !vRemoto.videoWidth) { aviso('Todavía no hay imagen que guardar.'); return false; }
    const c = document.createElement('canvas');
    c.width = vRemoto.videoWidth; c.height = vRemoto.videoHeight;
    c.getContext('2d').drawImage(vRemoto, 0, 0);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
    await alCapturar(blob, E.ticketId);
    return true;
  }

  // ---- Mensajes del servidor ----
  function recibir(m) {
    if (m.accion === 'llamando') {
      if (E.fase !== 'libre') return; // ocupado
      E = nuevo();
      E.fase = 'sonando'; E.ticketId = m.ticketId; E.asunto = m.asunto || ''; E.otro = m.de;
      montar(); pintar(); cambio();
      return;
    }
    if (m.ticketId !== E.ticketId) return;
    if (m.accion === 'aceptada' && E.fase === 'llamando') alAceptar(m.de).catch(e => { avisoError(e); colgar(); });
    else if (m.accion === 'senal') E.cola = E.cola.then(() => procesarSenal(m.datos)).catch(e => console.error('señal de vídeo', e));
    else if (m.accion === 'colgada') { aviso('La videollamada ha terminado.'); limpiar(); }
    else if (m.accion === 'rechazada') { aviso('No han aceptado la videollamada.'); limpiar(); }
    else if (m.accion === 'sin_respuesta') { aviso('Nadie ha respondido a la videollamada.'); limpiar(); }
    else if (m.accion === 'cancelada' && (E.fase === 'sonando' || E.fase === 'conectando')) limpiar();
  }

  // ---- Interfaz ----
  function montar() {
    vRemoto = h('video', { autoplay: true, playsInline: true });
    vLocal = h('video', { class: 'local', autoplay: true, playsInline: true, muted: true });
    cab = h('div', { class: 'video-cab' });
    sobre = h('div', {});
    botones = h('div', { class: 'video-botones' });
    capa = h('div', { class: ['video-capa', movil && 'movil'], role: 'dialog', 'aria-label': 'Videoasistencia' }, cab, h('div', { class: 'video-escena' }, vRemoto, vLocal, sobre), botones);
    contenedor.append(capa);
    if (E.local) vLocal.srcObject = E.local;
  }

  function pintarCabecera() {
    if (!cab) return;
    let estado = '';
    if (E.fase === 'en_curso') {
      const s = Math.floor((Date.now() - E.desde) / 1000);
      estado = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }
    cab.replaceChildren(
      h('div', { class: 'crece corta' }, h('b', {}, 'Videoasistencia'), ' ', h('span', { class: 'estado' }, E.ticketId || '')),
      E.fase === 'en_curso' && h('span', { class: 'vivo' }, h('span', { class: 'punto' }), 'EN VIVO'),
      E.fase === 'en_curso' && h('span', { class: 'estado mono' }, estado),
      !movil && h('button', { class: 'btn peq fantasma', style: 'color:#fff', type: 'button', title: 'Cambiar tamaño', onclick: () => { E.grande = !E.grande; capa.classList.toggle('grande', E.grande); } }, icono('monitor', 15)));
  }

  function pintarBotones() {
    if (!botones) return;
    const b = (clase, ic, titulo, fn, texto) => h('button', { class: 'vbtn ' + clase, type: 'button', title: titulo, 'aria-label': titulo, onclick: fn }, icono(ic, 20), texto);
    let lista = [];
    if (E.fase === 'sonando') {
      lista = [b('colgar', 'telefono', 'Rechazar', rechazar), b('aceptar ancho', 'video', 'Aceptar videollamada', aceptar, 'Aceptar')];
    } else if (E.fase === 'llamando' || E.fase === 'conectando') {
      lista = [b('colgar', 'telefono', 'Cancelar la llamada', colgar)];
    } else if (E.fase === 'en_curso') {
      lista = [
        b(E.micro ? '' : 'apagado', E.micro ? 'micro' : 'micro-off', E.micro ? 'Silenciar el micrófono' : 'Activar el micrófono', () => alternar('audio')),
        b(E.camara ? '' : 'apagado', E.camara ? 'video' : 'video-off', E.camara ? 'Apagar la cámara' : 'Encender la cámara', () => alternar('video')),
        movil && E.real && b('', 'girar', 'Cambiar de cámara', girarCamara),
        navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && b(E.pantalla ? 'apagado' : '', 'monitor', E.pantalla ? 'Dejar de compartir la pantalla' : 'Compartir mi pantalla', compartirPantalla),
        alCapturar && b('ancho', 'camara', 'Guardar este fotograma como evidencia del caso', () => capturar().catch(avisoError), 'Guardar evidencia'),
        b('colgar', 'telefono', 'Colgar', colgar),
      ];
    }
    botones.replaceChildren(...lista.filter(Boolean));
  }

  function pintar() {
    if (!capa) return;
    pintarCabecera();
    pintarBotones();
    const quien = E.otro || {};
    const centro = (texto, sub) => h('div', { class: 'video-centro' }, h('div', {},
      h('div', { class: 'avatar cliente' }, iniciales(quien.nombre || '?')),
      h('div', { class: 'quien' }, quien.nombre || ''), h('div', { class: 'que' }, texto), sub && h('div', { class: 'que' }, sub)));
    let nodos = [];
    if (E.fase === 'sonando') nodos = [centro('te llama por vídeo', quien.equipo)];
    else if (E.fase === 'conectando') nodos = [centro('Conectando…')];
    else if (E.fase === 'llamando') {
      nodos = [centro('Llamando…', E.destinatarios === 0 ? 'Ahora mismo no tiene la app abierta. Seguimos intentándolo.' : '')];
    } else if (E.fase === 'en_curso') {
      nodos = [
        !E.conectado && centro('Conectando el vídeo…'),
        h('div', { class: 'rotulo' }, [quien.nombre, quien.equipo].filter(Boolean).join(' · ')),
        E.mismoEquipo && h('div', { class: 'nota-audio' }, 'Sonido silenciado: las dos pantallas están en este equipo.'),
      ];
    }
    sobre.replaceChildren(...nodos.filter(Boolean));
    vLocal.hidden = E.fase === 'sonando';
  }

  return { llamar, recibir, aceptar, rechazar, colgar, capturar, fase: () => E.fase, ticketId: () => E.ticketId };
}
