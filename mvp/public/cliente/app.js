// App del cliente: contactar con el CAU por varios canales, adjuntar evidencias, consultar
// la ayuda y, sobre todo, saber siempre dónde está su caso sin tener que llamar.
import {
  h, $, icono, repintar, espera, api, subirEvidencia, conectarVivo, fijarIdentidad, cargarArranque, CFG,
  contacto, clienteDe, hora, cuando, hace, plazo, iniciales, pila, chipEstado, ICONO_CANAL, nombreCanal, canalEnFrase,
  aviso, avisoError, fijarCajaAvisos, abrirModal, abrirVisor, esImagen, cuerpoArticulo, articulo, estrellas,
} from '/comun/nucleo.js';
import { crearVideollamada } from '/comun/video.js';

const params = new URLSearchParams(location.search);
const INCRUSTADA = params.has('embed');
const app = $('#app');
const capas = $('#capas');
if (INCRUSTADA) document.body.classList.add('incrustada');

const S = {
  contactoId: null,
  tickets: [],
  conectado: true,
  nuevo: null,          // alta en curso
  borrador: {},         // mensaje a medio escribir por caso
  valorar: {},          // valoración a medio hacer por caso
  ayuda: { q: '', lista: null },
  populares: [],
  art: null,            // artículo abierto
  bajar: false,         // tras pintar, llevar la conversación al final
};

let vivo = null;
let video = null;

const yo = () => contacto(S.contactoId);
/** Cómo se presenta alguien al cliente. El servidor ya decide si se ve el nombre del técnico o solo su equipo. */
const quienEs = a => (a ? a.etiqueta || a.nombre || a.equipo || '' : '');
const guardarLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const leerLocal = k => { try { return localStorage.getItem(k); } catch { return null; } };

// ---- Navegación ---------------------------------------------------------------------------------

function ruta() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (p[0] === 'nuevo') return { vista: 'nuevo', canal: p[1] || 'chat' };
  if (p[0] === 'caso' && p[1]) return { vista: 'caso', id: p[1] };
  if (p[0] === 'casos') return { vista: 'casos' };
  if (p[0] === 'ayuda') return p[1] ? { vista: 'articulo', id: p[1] } : { vista: 'ayuda' };
  return { vista: 'inicio' };
}

function ir(hash) {
  if (location.hash === hash) alNavegar();
  else location.hash = hash;
}

async function alNavegar() {
  const r = ruta();
  if (r.vista === 'nuevo') {
    if (!S.nuevo || S.nuevo.canal !== r.canal) iniciarAlta(r.canal);
  } else {
    S.nuevo = null;
  }
  if (r.vista === 'caso') S.bajar = true;
  if (r.vista === 'articulo') {
    S.art = null;
    articulo(r.id).then(a => { S.art = a; pintar(); }).catch(avisoError);
  }
  if (r.vista === 'ayuda' && S.ayuda.lista == null) buscarAyuda();
  pintar();
}

function pintar() {
  if (!CFG.listo || !S.contactoId) return;
  repintar(app, vista);
  if (S.bajar) {
    S.bajar = false;
    const c = $('.conv', app);
    if (c) c.scrollTop = c.scrollHeight;
  }
}

// ---- Datos ----------------------------------------------------------------------------------------

function guardarTicket(t) {
  const i = S.tickets.findIndex(x => x.id === t.id);
  if (i >= 0) S.tickets[i] = t; else S.tickets.unshift(t);
  S.tickets.sort((a, b) => b.actualizado.localeCompare(a.actualizado));
}

async function cargar() {
  try {
    S.tickets = await api('/api/tickets');
    S.tickets.sort((a, b) => b.actualizado.localeCompare(a.actualizado));
    if (!S.populares.length) S.populares = (await api('/api/kb?max=3')).articulos;
  } catch (e) { avisoError(e); }
  pintar();
}

async function entrarComo(id) {
  if (!contacto(id)) id = CFG.clientes[0].contactos[0].id;
  S.contactoId = id;
  S.tickets = [];
  S.nuevo = null;
  guardarLocal('ia-contacto', id);
  fijarIdentidad({ rol: 'cliente', id });
  if (vivo) vivo.reconectar();
  else vivo = conectarVivo({ alRecibir, alConectar: cargar, alCambiarEstado: ok => { S.conectado = ok; pintar(); } });
}

function alRecibir(m) {
  if (m.t === 'ticket') {
    const antes = S.tickets.find(x => x.id === m.ticket.id);
    guardarTicket(m.ticket);
    notificar(antes, m.ticket);
    pintar();
  } else if (m.t === 'video') {
    video.recibir(m);
  } else if (m.t === 'reinicio') {
    ir('#/');
    cargar();
  }
}

/** Avisa de lo nuevo en un caso que el cliente no está mirando en ese momento. */
function notificar(antes, t) {
  const r = ruta();
  if (r.vista === 'caso' && r.id === t.id) return;
  const vistos = new Set((antes ? antes.eventos : []).map(e => e.id));
  const nuevos = t.eventos.filter(e => !vistos.has(e.id) && !(e.actor && e.actor.rol === 'cliente' && e.actor.id === S.contactoId));
  const e = nuevos[nuevos.length - 1];
  if (!e) return;
  let texto = null;
  if (e.tipo === 'escalado') texto = e.datos.devolucion ? `${t.id}: tu caso vuelve al CAU` : `${t.id}: tu caso pasa a ${e.datos.a.nombre} (nivel ${e.datos.a.nivel})`;
  else if (e.tipo === 'mensaje') texto = `${quienEs(e.actor)}: ${e.texto.slice(0, 90)}`;
  else if (e.tipo === 'tomado') texto = `${t.id}: ${seOcupa(e)}`;
  else if (e.tipo === 'resuelto') texto = `${t.id}: tu caso está resuelto. Confírmalo cuando puedas.`;
  else if (e.tipo === 'creado') texto = `Nuevo caso ${t.id} abierto por ${canalEnFrase(t.canal)}`;
  else if (e.tipo === 'kb_enviado') texto = `${quienEs(e.actor)} te ha enviado un artículo de ayuda`;
  if (texto) aviso(texto, { alPulsar: () => ir('#/caso/' + t.id) });
}

/** Texto de «alguien se ha hecho cargo», con o sin nombre del técnico y con el técnico dedicado. */
function seOcupa(e) {
  const a = e.actor, dedicado = e.datos && e.datos.dedicado;
  if (a.nombre) return `${a.nombre}, de ${a.equipo}${dedicado ? ' y tu técnico habitual' : ''}, se ha hecho cargo de tu caso`;
  return dedicado ? `Tu técnico habitual de ${a.equipo} se ha hecho cargo de tu caso` : `Un técnico de ${a.equipo} se ha hecho cargo de tu caso`;
}

// ---- Piezas comunes -------------------------------------------------------------------------------

function cabecera(titulo, { atras = null, derecha = null } = {}) {
  return h('header', { class: 'cab' },
    atras && h('button', { class: 'btn fantasma icono', type: 'button', 'aria-label': 'Volver', onclick: atras }, icono('izquierda', 22)),
    h('h1', { class: 'crece corta' }, titulo), derecha);
}

function barra(activa) {
  const b = (id, ic, texto, hash) => h('button', { type: 'button', class: activa === id ? 'activa' : '', onclick: () => ir(hash) }, icono(ic, 21), texto);
  return h('nav', { class: 'barra' }, b('inicio', 'inicio', 'Inicio', '#/'), b('casos', 'formulario', 'Mis casos', '#/casos'), b('ayuda', 'libro', 'Ayuda', '#/ayuda'));
}

const seccion = (titulo, contenido, enlace) => h('section', { class: 'seccion' }, h('h2', {}, titulo, enlace), contenido);

function llevaTexto(t) {
  if (t.estado === 'cerrado') return `Cerrado · lo resolvió ${t.resolucion ? t.resolucion.equipo : t.equipo.nombre}`;
  if (t.estado === 'resuelto') return `Resuelto por ${t.resolucion ? t.resolucion.equipo : t.equipo.nombre}`;
  return `Lo lleva ${t.equipo.nombre} · nivel ${t.equipo.nivel}` + (t.tecnico ? ` · ${t.tecnico}` : t.asignado ? ' · técnico asignado' : '');
}

function tarjetaCaso(t) {
  return h('button', { class: 'caso-t' + (t.estado !== 'cerrado' ? ' vivo' : ''), type: 'button', onclick: () => ir('#/caso/' + t.id) },
    h('div', { class: 'fila' }, chipEstado(t.estado, true), h('span', { class: 'mono tenue' }, t.id), h('span', { class: 'crece' }), h('small', { class: 'tenue' }, hace(t.actualizado))),
    h('h3', {}, t.asunto),
    h('div', { class: 'lleva' }, h('span', { class: 'chip n' + t.equipo.nivel }, 'N' + t.equipo.nivel), llevaTexto(t)));
}

function filaCaso(t) {
  return h('button', { class: 'caso-fila', type: 'button', onclick: () => ir('#/caso/' + t.id) },
    h('div', { class: 'crece' }, h('b', { class: 'corta' }, t.asunto), h('small', {}, `${t.id} · ${cuando(t.creado)} · ${llevaTexto(t)}`)),
    icono('derecha', 18));
}

function filaArticulo(a) {
  return h('button', { class: 'art-fila', type: 'button', onclick: () => ir('#/ayuda/' + a.id) },
    icono('libro', 18), h('div', { class: 'crece' }, h('b', {}, a.titulo), h('small', {}, a.resumen)), icono('derecha', 18));
}

// ---- Inicio -----------------------------------------------------------------------------------------

function hoja(titulo, opciones, nota) {
  const ctl = abrirModal({
    titulo, contenedor: capas,
    cuerpo: () => [opciones.map(o => h(o.href ? 'a' : 'button', {
      class: 'hoja-op', type: o.href ? null : 'button', href: o.href || null, target: o.href && o.href.startsWith('http') ? '_blank' : null, rel: o.href ? 'noopener' : null,
      onclick: () => { ctl.cerrar(); if (o.accion) o.accion(); },
    }, h('span', { class: 'redondo' }, icono(o.icono, 20)), h('span', { class: 'crece' }, h('b', {}, o.titulo), h('small', {}, o.sub)))), nota && h('div', { class: 'hoja-nota' }, nota)],
  });
}

function canales() {
  const c = CFG.marca.cau;
  // El orden es el que pidió el equipo: el formulario es el canal principal; chat y vídeo, los últimos.
  const lista = [
    { icono: 'formulario', titulo: 'Formulario', sub: 'Con todos los detalles', principal: true, accion: () => ir('#/nuevo/formulario') },
    { icono: 'telefono', titulo: 'Teléfono', sub: 'Llama o te llamamos', accion: () => hoja('Teléfono', [
      { icono: 'telefono', titulo: 'Llamar al CAU', sub: c.telefono, href: 'tel:' + c.telefonoEnlace },
      { icono: 'reloj', titulo: 'Prefiero que me llaméis', sub: 'Déjanos una frase y te llamamos nosotros', accion: () => ir('#/nuevo/telefono') },
    ], 'Si llamas, el técnico abre el caso por ti y lo verás aquí al momento, con su estado y qué equipo lo lleva.') },
    { icono: 'whatsapp', titulo: 'WhatsApp', sub: c.whatsapp, accion: () => hoja('WhatsApp', [
      { icono: 'whatsapp', titulo: 'Abrir WhatsApp', sub: 'Chatea con el CAU en el ' + c.whatsapp, href: 'https://wa.me/' + c.whatsappEnlace },
    ], 'Escríbenos como a cualquier contacto. Tu conversación se convierte en un caso que puedes seguir desde esta app.') },
    { icono: 'email', titulo: 'Correo', sub: c.email, accion: () => hoja('Correo', [
      { icono: 'email', titulo: 'Escribir un correo', sub: c.email, href: 'mailto:' + c.email },
    ], 'Tu correo abre un caso automáticamente. Si respondes al mismo hilo, se añade al mismo caso.') },
    { icono: 'video', titulo: 'Videollamada', sub: 'Enséñanos el problema', accion: () => ir('#/nuevo/video') },
    { icono: 'chat', titulo: 'Chat', sub: 'Escríbenos ahora', accion: () => ir('#/nuevo/chat') },
  ];
  return h('div', { class: 'canales' }, lista.map(x => h('button', { class: 'canal' + (x.principal ? ' principal' : ''), type: 'button', onclick: x.accion },
    h('span', { class: 'redondo' }, icono(x.icono, 19)), h('b', {}, x.titulo), h('small', {}, x.sub))));
}

function elegirPersona() {
  const ctl = abrirModal({
    titulo: 'Entrar como…', subtitulo: 'Usuarios de ejemplo para la demo', contenedor: capas,
    cuerpo: () => CFG.clientes.map(c => [
      h('div', { class: 'grupo-personas' }, `${c.nombre} · ${CFG.catalogo.contratos[c.contrato].nombre}`),
      c.contactos.map(k => h('button', { class: 'hoja-op', type: 'button', onclick: () => { ctl.cerrar(); entrarComo(k.id); ir('#/'); } },
        h('span', { class: 'avatar cliente g' }, iniciales(k.nombre)), h('span', { class: 'crece' }, h('b', {}, k.nombre), h('small', {}, k.cargo)),
        k.id === S.contactoId && icono('check', 18))),
    ]),
  });
}

function vistaInicio() {
  const c = yo(), cli = clienteDe(c.clienteId);
  const vivos = S.tickets.filter(t => t.estado !== 'cerrado');
  const cerrados = S.tickets.filter(t => t.estado === 'cerrado');
  return [
    h('header', { class: 'cab' },
      h('span', { class: 'logo crece' }, h('span', { class: 'logo-marca' }, icono('logo', 15)), CFG.marca.nombre),
      !S.conectado && h('span', { class: 'chip aviso' }, 'Sin conexión'),
      h('button', { class: 'avatar cliente', type: 'button', title: 'Cambiar de usuario (demo)', onclick: elegirPersona }, iniciales(c.nombre))),
    h('main', { class: 'cuerpo', dataset: { sk: 'inicio' } },
      h('div', { class: 'saludo' }, h('h1', {}, `Hola, ${pila(c.nombre)}`), h('p', { class: 'tenue' }, `${cli.nombre} · contrato ${CFG.catalogo.contratos[cli.contrato].nombre}`)),
      vivos.length > 0 && seccion(vivos.length === 1 ? 'Tu caso en curso' : 'Tus casos en curso', vivos.map(tarjetaCaso)),
      seccion('¿Cómo quieres contactar con el CAU?', [canales(), h('p', { class: 'horario tenue' }, icono('reloj', 14), `Horario de tu contrato ${CFG.catalogo.contratos[cli.contrato].nombre}: ${CFG.catalogo.contratos[cli.contrato].horario || CFG.marca.cau.horario}`)]),
      seccion('Resuélvelo tú mismo', [
        h('div', { class: 'buscador' }, icono('buscar', 17), h('input', { type: 'search', placeholder: 'Busca en la ayuda: VPN, contraseña…', readOnly: true, onclick: () => ir('#/ayuda') })),
        S.populares.map(filaArticulo),
      ]),
      cerrados.length > 0 && seccion('Casos anteriores', cerrados.slice(0, 3).map(filaCaso), h('a', { href: '#/casos' }, 'Ver todos'))),
    barra('inicio'),
  ];
}

function vistaCasos() {
  return [
    cabecera('Mis casos'),
    h('main', { class: 'cuerpo', dataset: { sk: 'casos' } },
      S.tickets.length ? S.tickets.map(tarjetaCaso) : h('div', { class: 'vacio' }, icono('formulario', 30), h('p', {}, 'Todavía no has abierto ningún caso.'))),
    barra('casos'),
  ];
}

// ---- Ayuda (base de conocimiento para el cliente) -------------------------------------------------

const buscarAyuda = espera(async () => {
  try {
    const q = S.ayuda.q.trim();
    S.ayuda.lista = (await api('/api/kb?' + new URLSearchParams(q ? { q, max: '8' } : { max: '30' }))).articulos;
  } catch { S.ayuda.lista = []; }
  pintar();
}, 250);

function vistaAyuda() {
  const lista = S.ayuda.lista;
  return [
    cabecera('Ayuda'),
    h('main', { class: 'cuerpo', dataset: { sk: 'ayuda' } },
      h('div', { class: 'buscador' }, icono('buscar', 17),
        h('input', { type: 'search', placeholder: '¿Qué te pasa? Por ejemplo: la VPN no conecta', value: S.ayuda.q, dataset: { fk: 'ayuda-q' }, oninput: e => { S.ayuda.q = e.target.value; buscarAyuda(); } })),
      lista == null ? h('div', { class: 'vacio' }, 'Buscando…')
        : lista.length ? lista.map(filaArticulo)
          : h('div', { class: 'vacio' }, icono('buscar', 28), h('p', {}, 'No hemos encontrado nada con esas palabras.'),
            h('button', { class: 'btn primario', type: 'button', style: 'margin-top:12px', onclick: () => ir('#/nuevo/chat') }, 'Abrir un caso'))),
    barra('ayuda'),
  ];
}

function vistaArticulo(id) {
  const a = S.art && S.art.id === id ? S.art : null;
  return [
    cabecera('Ayuda', { atras: () => history.length > 1 ? history.back() : ir('#/ayuda') }),
    h('main', { class: 'cuerpo', dataset: { sk: 'art' } },
      !a ? h('div', { class: 'vacio' }, 'Cargando…') : h('article', { class: 'art' },
        h('h2', {}, a.titulo), cuerpoArticulo(a),
        h('div', { class: 'util' },
          h('button', { class: 'btn exito', type: 'button', onclick: () => { api(`/api/kb/${a.id}/voto`, { metodo: 'POST', cuerpo: { util: true, contexto: 'articulo' } }).catch(() => {}); aviso('Nos alegra haberte ayudado.', { tipo: 'ok' }); ir('#/'); } }, icono('pulgar', 16), 'Me ha servido'),
          h('button', { class: 'btn', type: 'button', onclick: () => ir('#/nuevo/chat') }, 'Sigo necesitando ayuda')))),
    barra('ayuda'),
  ];
}

// ---- Alta de un caso --------------------------------------------------------------------------------

const TITULOS_ALTA = {
  chat: ['Cuéntanos qué pasa', 'Con tus palabras. Un técnico del CAU te contestará en este mismo chat.'],
  video: ['Videollamada con el CAU', 'Dinos en una frase qué ocurre y te atendemos por vídeo para que puedas enseñárnoslo.'],
  telefono: ['Te llamamos', 'Dinos en una frase qué ocurre y un técnico del CAU te llamará.'],
  formulario: ['Nuevo caso', 'Rellena los detalles: cuanto más sepamos, antes lo resolveremos.'],
};

function iniciarAlta(canal) {
  if (!TITULOS_ALTA[canal]) canal = 'formulario';
  S.nuevo = { canal, paso: 1, texto: '', servicio: '', tipo: '', elegido: { servicio: false, tipo: false }, impacto: 'usuario', urgencia: 'media',
    archivos: [], kb: [], abierto: null, enviando: false, hecho: false };
}

const analizar = espera(async () => {
  const n = S.nuevo;
  if (!n) return;
  const texto = n.texto.trim();
  if (texto.length < 10) { n.kb = []; pintar(); return; }
  try {
    const pista = await api('/api/clasificar', { metodo: 'POST', cuerpo: { texto } });
    if (S.nuevo !== n) return;
    if (!n.elegido.servicio) n.servicio = pista.servicio || '';
    if (!n.elegido.tipo) n.tipo = pista.tipo || '';
    const q = new URLSearchParams({ q: texto, max: '3' });
    if (n.servicio) q.set('servicio', n.servicio);
    if (n.tipo) q.set('tipo', n.tipo);
    const r = await api('/api/kb?' + q);
    if (S.nuevo !== n) return;
    n.kb = r.articulos;
    pintar();
  } catch { /* sin sugerencias: el alta sigue funcionando */ }
}, 380);

function anadirArchivos(lista) {
  const n = S.nuevo;
  for (const f of lista) {
    if (n.archivos.length >= 6) { aviso('Puedes adjuntar hasta seis archivos al abrir el caso. Después podrás añadir más.'); break; }
    if (f.size > 25 * 1024 * 1024) { aviso(`«${f.name}» supera los 25 MB.`, { tipo: 'error' }); continue; }
    n.archivos.push({ archivo: f, url: esImagen(f.type) ? URL.createObjectURL(f) : null });
  }
  pintar();
}

function selectorArchivos({ camara = false, alElegir }) {
  const input = h('input', { type: 'file', multiple: !camara, accept: camara ? 'image/*' : null, capture: camara ? 'environment' : null, hidden: true,
    onchange: () => { alElegir([...input.files]); input.value = ''; } });
  return input;
}

async function enviarAlta() {
  const n = S.nuevo;
  if (!n || n.enviando) return;
  n.enviando = true;
  pintar();
  try {
    const cuerpo = { canal: n.canal, descripcion: n.texto.trim(), impacto: n.impacto, urgencia: n.urgencia, kbVistos: n.kb.map(k => ({ id: k.id })), devolverLlamada: n.canal === 'telefono' };
    // Si el cliente no ha tocado la clasificación, se deja que la deduzca el servidor (y así consta como «deducida»).
    if (n.servicio && (n.elegido.servicio || n.canal === 'formulario')) cuerpo.servicio = n.servicio;
    if (n.tipo && (n.elegido.tipo || n.canal === 'formulario')) cuerpo.tipo = n.tipo;
    const t = await api('/api/tickets', { metodo: 'POST', cuerpo });
    for (const a of n.archivos) {
      try { await subirEvidencia(t.id, a.archivo); } catch (e) { avisoError(e); }
    }
    guardarTicket(t);
    S.nuevo = null;
    ir('#/caso/' + t.id);
    if (n.canal === 'video') setTimeout(() => video.llamar(t.id, { asunto: t.asunto, a: 'CAU' }), 500);
    else aviso(n.canal === 'telefono' ? 'Recibido. Te llamamos enseguida.' : `Caso ${t.id} abierto. Ya lo tiene el CAU.`, { tipo: 'ok' });
  } catch (e) {
    n.enviando = false;
    avisoError(e);
    pintar();
  }
}

async function ayudaResolvio(a) {
  const n = S.nuevo;
  try { await api(`/api/kb/${a.id}/voto`, { metodo: 'POST', cuerpo: { util: true, contexto: 'alta', texto: n.texto } }); } catch { /* no impide seguir */ }
  n.hecho = true;
  pintar();
}

function vistaAlta() {
  const n = S.nuevo;
  const [titulo, sub] = TITULOS_ALTA[n.canal];
  const textoOk = n.texto.trim().length >= 8;
  const esFormulario = n.canal === 'formulario';
  const volver = () => { if (n.paso === 2 && !n.hecho) { n.paso = 1; pintar(); } else ir('#/'); };

  if (n.hecho) {
    return [cabecera(nombreCanal(n.canal), { atras: () => ir('#/') }),
      h('main', { class: 'cuerpo' }, h('div', { class: 'hecho' },
        h('div', { class: 'circulo' }, icono('check', 38)), h('h2', {}, 'Resuelto sin esperar'),
        h('p', {}, 'No ha hecho falta abrir un caso. Si vuelve a ocurrir, aquí nos tienes.'),
        h('button', { class: 'btn primario', type: 'button', onclick: () => ir('#/') }, 'Volver al inicio')))];
  }

  if (n.paso === 2) {
    return [
      cabecera('Antes de enviarlo', { atras: volver }),
      h('main', { class: 'cuerpo alta', dataset: { sk: 'alta2' } },
        h('h2', {}, 'Esto podría resolverlo ahora'),
        h('p', { class: 'sub' }, 'Hemos encontrado ayuda relacionada con lo que nos cuentas. Si no te sirve, envía el caso y lo vemos nosotros.'),
        n.kb.map(a => {
          const abierto = n.abierto === a.id;
          const completo = abierto && S.art && S.art.id === a.id ? S.art : null;
          return h('div', { class: 'art-acordeon' },
            h('button', { type: 'button', 'aria-expanded': String(abierto), onclick: () => {
              n.abierto = abierto ? null : a.id;
              if (!abierto) articulo(a.id).then(x => { S.art = x; pintar(); }).catch(avisoError);
              pintar();
            } }, icono('libro', 18), h('span', { class: 'crece' }, h('b', {}, a.titulo), h('small', {}, a.resumen)), icono(abierto ? 'abajo' : 'derecha', 18)),
            abierto && h('div', { class: 'dentro' }, completo ? [
              h('ol', { class: 'kb-pasos' }, completo.pasos.map(p => h('li', {}, p))),
              h('div', { class: 'util' },
                h('button', { class: 'btn exito', type: 'button', onclick: () => ayudaResolvio(a) }, icono('pulgar', 16), 'Me ha servido'),
                h('button', { class: 'btn', type: 'button', onclick: () => { n.abierto = null; pintar(); } }, 'No me sirve')),
            ] : 'Cargando…'));
        })),
      h('footer', { class: 'pie' }, h('button', { class: 'btn primario ancho', type: 'button', disabled: n.enviando, onclick: enviarAlta },
        n.enviando ? 'Enviando…' : 'Sigo necesitando ayuda · Enviar al CAU')),
    ];
  }

  const inFoto = selectorArchivos({ camara: true, alElegir: anadirArchivos });
  const inArchivo = selectorArchivos({ alElegir: anadirArchivos });
  const seg = (campo, opciones) => h('div', { class: 'segmentos' }, opciones.map(o =>
    h('button', { class: 'chip-btn' + (n[campo] === o.id ? ' activo' : ''), type: 'button', onclick: () => { n[campo] = o.id; pintar(); } }, o.nombre)));
  const sel = (campo, opciones, vacio) => h('select', { value: n[campo], dataset: { fk: 'alta-' + campo }, onchange: e => { n[campo] = e.target.value; n.elegido[campo] = true; analizar(); pintar(); } },
    h('option', { value: '' }, vacio), opciones.map(o => h('option', { value: o.id }, o.nombre)));
  const deducido = (n.servicio && !n.elegido.servicio) || (n.tipo && !n.elegido.tipo);
  const siguiente = () => { if (n.kb.length) { n.paso = 2; pintar(); } else enviarAlta(); };

  return [
    cabecera(nombreCanal(n.canal), { atras: volver }),
    h('main', { class: 'cuerpo alta', dataset: { sk: 'alta1' } },
      h('h2', {}, titulo), h('p', { class: 'sub' }, sub),
      h('textarea', { placeholder: 'Por ejemplo: desde esta mañana no puedo imprimir en la impresora de recepción.', value: n.texto, dataset: { fk: 'alta-texto' }, 'aria-label': 'Qué ocurre',
        oninput: e => {
          n.texto = e.target.value;
          const b = $('#alta-sig', app);
          if (b) b.disabled = n.texto.trim().length < 8;
          analizar();
        },
        onpaste: e => { const fs = [...(e.clipboardData ? e.clipboardData.files : [])]; if (fs.length) { e.preventDefault(); anadirArchivos(fs); } } }),
      (esFormulario || n.servicio || n.tipo) && h('div', { class: 'grupo' },
        h('div', { class: 'dos' },
          h('label', { class: 'campo', style: 'margin:0' }, h('span', {}, 'Servicio afectado'), sel('servicio', CFG.catalogo.servicios, 'Sin indicar')),
          h('label', { class: 'campo', style: 'margin:0' }, h('span', {}, 'Qué ocurre'), sel('tipo', CFG.catalogo.tipos, 'Sin indicar'))),
        deducido && h('p', { class: 'deducido' }, icono('rayo', 13), 'Lo hemos deducido de tu texto. Cámbialo si no es correcto.')),
      h('div', { class: 'grupo' }, h('span', { class: 'etiqueta' }, '¿A quién afecta?'), seg('impacto', CFG.catalogo.impactos)),
      h('div', { class: 'grupo' }, h('span', { class: 'etiqueta' }, '¿Puedes seguir trabajando?'), seg('urgencia', CFG.catalogo.urgencias)),
      h('div', { class: 'grupo' }, h('span', { class: 'etiqueta' }, 'Adjunta una foto, una captura o un archivo'),
        h('div', { class: 'adjuntos' },
          n.archivos.map((a, i) => h('div', { class: 'adj', title: a.archivo.name }, a.url ? h('img', { src: a.url, alt: a.archivo.name }) : icono('archivo', 22),
            h('button', { type: 'button', 'aria-label': 'Quitar ' + a.archivo.name, onclick: () => { n.archivos.splice(i, 1); pintar(); } }, icono('x', 12)))),
          h('button', { class: 'btn', type: 'button', onclick: () => inFoto.click() }, icono('camara', 16), 'Foto'),
          h('button', { class: 'btn', type: 'button', onclick: () => inArchivo.click() }, icono('clip', 16), 'Archivo'),
          inFoto, inArchivo)),
      n.kb.length > 0 && h('div', { class: 'hoja-nota', style: 'margin-top:16px' }, icono('libro', 14), ` Hemos encontrado ${n.kb.length === 1 ? 'un artículo' : n.kb.length + ' artículos'} de ayuda que ${n.kb.length === 1 ? 'podría' : 'podrían'} resolverlo. Te ${n.kb.length === 1 ? 'lo' : 'los'} enseñamos antes de enviar.`)),
    h('footer', { class: 'pie' }, h('button', { class: 'btn primario ancho', id: 'alta-sig', type: 'button', disabled: !textoOk || n.enviando, onclick: siguiente },
      n.enviando ? 'Enviando…' : n.kb.length ? 'Continuar' : 'Enviar al CAU')),
  ];
}

// ---- Un caso: dónde está y la conversación -----------------------------------------------------------

function rastro(t) {
  const cerrado = t.estado === 'cerrado' || t.estado === 'resuelto';
  // Tramos consecutivos del mismo equipo (una reapertura, por ejemplo) se muestran como uno solo.
  const tramos = [];
  for (const r of t.ruta) {
    const u = tramos[tramos.length - 1];
    if (u && u.id === r.id) u.hasta = r.hasta; else tramos.push({ ...r });
  }
  const pasos = [
    h('li', { class: 'hecho-p' }, h('div', { class: 'bola' }), h('b', {}, 'Tú'), h('span', {}, hora(t.creado))),
    tramos.map((r, i) => {
      const actual = !cerrado && i === tramos.length - 1;
      return h('li', { class: `n${r.nivel} ${actual ? 'actual' : 'hecho-p'}` }, h('div', { class: 'bola' }), h('b', {}, r.nombre), h('span', {}, 'Nivel ' + r.nivel));
    }),
    h('li', { class: 'fin ' + (cerrado ? 'hecho-p' : '') }, h('div', { class: 'bola' }, cerrado && icono('check', 10)), h('b', {}, 'Resuelto'), cerrado && t.resueltoEn && h('span', {}, hora(t.resueltoEn))),
  ];
  let titulo, detalle, etiqueta = 'Lo lleva';
  if (cerrado) {
    etiqueta = t.estado === 'cerrado' ? 'Caso cerrado' : 'Resuelto por';
    titulo = t.resolucion ? t.resolucion.equipo : t.equipo.nombre;
    detalle = t.estado === 'cerrado' ? 'Gracias por confirmarlo.' : 'Confirma abajo que todo funciona.';
  } else {
    titulo = t.equipo.nombre;
    const nivel = t.equipo.nivel === 1 ? 'Primer nivel de atención' : `${t.equipo.departamento ? t.equipo.departamento + ' · e' : 'E'}specialistas de nivel ${t.equipo.nivel}`;
    // El nombre del técnico solo llega si la organización ha decidido enseñarlo (vistaCliente.nombreTecnico).
    detalle = nivel + (t.tecnico ? ` · ${t.tecnico} se está ocupando` : t.asignado ? ' · un técnico se está ocupando' : ' · en cola, enseguida se asigna un técnico');
  }
  const p = plazo(t.sla.resolucionAntes);
  return h('section', { class: 'rastro', 'aria-label': 'Dónde está mi caso' },
    h('div', { class: 'quien' },
      h('span', { class: 'avatar g n' + t.equipo.nivel }, icono(cerrado ? 'check' : 'cascos', 19)),
      h('div', { class: 'crece' }, h('small', {}, etiqueta), h('h2', {}, titulo), h('p', {}, detalle)),
      chipEstado(t.estado, true)),
    h('ol', { class: 'pasos' }, pasos),
    !cerrado && h('div', { class: 'compromiso' }, icono('reloj', 14), `Compromiso de resolución: ${cuando(t.sla.resolucionAntes)}`, h('span', { class: 'chip ' + p.clase }, p.texto)));
}

function eventoCliente(e, t) {
  const mio = e.actor && e.actor.rol === 'cliente';
  const quien = quienEs(e.actor);
  const pastilla = (...x) => h('div', { class: 'pastilla' }, x);
  switch (e.tipo) {
    case 'creado': {
      const d = e.datos || {};
      return [
        pastilla(d.enNombreDe ? `${quien} abrió este caso por ${canalEnFrase(d.canal)} en tu nombre · ${cuando(e.cuando)}` : `Caso abierto por ${canalEnFrase(d.canal)} · ${cuando(e.cuando)}`),
        h('div', { class: 'burbuja mia' }, e.texto, h('span', { class: 'h' }, hora(e.cuando))),
        d.devolverLlamada && pastilla('Has pedido que te llamemos'),
      ];
    }
    case 'mensaje':
      return h('div', { class: 'burbuja' + (mio ? ' mia' : '') }, !mio && h('span', { class: 'de' }, quien), e.texto, h('span', { class: 'h' }, hora(e.cuando)));
    case 'evidencia': {
      const d = e.datos;
      const ev = { nombre: d.nombre, mime: d.mime, url: d.url, nota: e.texto };
      return h('div', { class: 'burbuja con-img' + (mio ? ' mia' : '') },
        h('button', { type: 'button', title: 'Ver ' + d.nombre, onclick: () => abrirVisor(ev, capas) },
          esImagen(d.mime) ? h('img', { src: d.url, alt: d.nombre }) : h('span', { class: 'fila', style: 'padding:6px 8px' }, icono('archivo', 18), d.nombre)),
        h('div', { class: 'pieimg' }, !mio && h('span', { class: 'de' }, quien), e.texto || (d.origen === 'video' ? 'Captura de la videoasistencia' : d.nombre)));
    }
    case 'kb_cliente':
      return pastilla('Antes de abrirlo consultaste: ' + e.datos.articulos.map(a => `«${a.titulo}»`).join(', '));
    case 'kb_enviado':
      return h('button', { class: 'kb-envio', type: 'button', onclick: () => ir('#/ayuda/' + e.datos.articuloId) },
        icono('libro', 20), h('span', { class: 'crece' }, h('small', {}, quien + ' te recomienda'), h('b', {}, e.datos.titulo)), icono('derecha', 18));
    case 'tomado':
      return pastilla(`${seOcupa(e)} · ${hora(e.cuando)}`);
    case 'escalado':
      return h('div', { class: 'salto n' + e.datos.a.nivel },
        h('div', { class: 't' }, icono('escalar', 17), e.datos.devolucion ? `Tu caso vuelve al ${e.datos.a.nombre}` : `Tu caso pasa a ${e.datos.a.nombre}`),
        h('p', {}, e.texto),
        h('div', { class: 'h' }, [e.datos.a.departamento, 'nivel ' + e.datos.a.nivel, cuando(e.cuando)].filter(Boolean).join(' · ')));
    case 'espera':
      return pastilla(e.datos.activa ? 'Necesitamos tu respuesta para continuar' : 'Seguimos trabajando en tu caso');
    case 'video': {
      const f = e.datos.fase;
      const min = Math.max(1, Math.round((e.datos.duracionSeg || 0) / 60));
      return pastilla(icono('video', 12), ' ', f === 'inicio' ? `Videoasistencia iniciada · ${hora(e.cuando)}` : f === 'fin' ? `Videoasistencia finalizada · ${min} min` : f === 'rechazada' ? 'Videollamada no aceptada' : 'Videollamada sin respuesta');
    }
    case 'resuelto':
      return h('div', { class: 'resuelto-c' }, h('div', { class: 't' }, icono('check', 17), `Resuelto por ${e.datos.equipo}`), h('p', {}, e.texto), h('div', { class: 'tenue', style: 'font-size:11px;margin-top:5px' }, `${quien} · ${cuando(e.cuando)}`));
    case 'reabierto':
      return pastilla(`Has reabierto el caso: «${e.texto}»`);
    case 'cerrado':
      return pastilla('Has confirmado la solución · ', estrellas(e.datos.puntuacion, 11));
    default:
      return null;
  }
}

function tarjetaConfirmar(t) {
  const v = S.valorar[t.id] || (S.valorar[t.id] = { puntuacion: 5, comentario: '', ocupado: false });
  const confirmar = async () => {
    v.ocupado = true; pintar();
    try { guardarTicket(await api(`/api/tickets/${t.id}/confirmar`, { metodo: 'POST', cuerpo: { puntuacion: v.puntuacion, comentario: v.comentario } })); aviso('Gracias. Caso cerrado.', { tipo: 'ok' }); }
    catch (e) { avisoError(e); }
    v.ocupado = false; S.bajar = true; pintar();
  };
  const reabrir = () => {
    let motivo = '';
    const ctl = abrirModal({
      titulo: '¿Qué sigue fallando?', contenedor: capas,
      cuerpo: () => h('textarea', { placeholder: 'Cuéntanos qué ocurre ahora', value: motivo, dataset: { fk: 'reabrir' }, oninput: e => { motivo = e.target.value; } }),
      pie: () => [h('button', { class: 'btn', type: 'button', onclick: () => ctl.cerrar() }, 'Cancelar'),
        h('button', { class: 'btn primario', type: 'button', onclick: async () => {
          try { guardarTicket(await api(`/api/tickets/${t.id}/reabrir`, { metodo: 'POST', cuerpo: { motivo } })); ctl.cerrar(); S.bajar = true; pintar(); }
          catch (e) { ctl.error = e.message; ctl.pintar(); }
        } }, 'Reabrir el caso')],
    });
  };
  return h('div', { class: 'confirma' },
    h('h3', {}, '¿Se ha solucionado?'),
    h('div', { class: 'elige', role: 'radiogroup', 'aria-label': 'Valoración' }, [1, 2, 3, 4, 5].map(i =>
      h('button', { type: 'button', class: i <= v.puntuacion ? 'on' : '', 'aria-label': `${i} de 5`, onclick: () => { v.puntuacion = i; pintar(); } }, icono('estrella', 28)))),
    h('textarea', { placeholder: 'Comentario (opcional)', value: v.comentario, dataset: { fk: 'valorar-' + t.id }, oninput: e => { v.comentario = e.target.value; } }),
    h('div', { class: 'fila envuelve' },
      h('button', { class: 'btn exito crece', type: 'button', disabled: v.ocupado, onclick: confirmar }, icono('check', 16), 'Sí, cerrar el caso'),
      h('button', { class: 'btn', type: 'button', disabled: v.ocupado, onclick: reabrir }, 'No, sigue fallando')));
}

async function enviarMensaje(t) {
  const texto = (S.borrador[t.id] || '').trim();
  if (!texto) return;
  S.borrador[t.id] = '';
  S.bajar = true;
  pintar();
  try { guardarTicket(await api(`/api/tickets/${t.id}/mensajes`, { metodo: 'POST', cuerpo: { texto } })); }
  catch (e) { S.borrador[t.id] = texto; avisoError(e); }
  S.bajar = true;
  pintar();
}

async function adjuntarA(t, archivos) {
  for (const f of archivos) {
    try {
      aviso(`Subiendo «${f.name || 'imagen'}»…`, { ms: 1800 });
      const r = await subirEvidencia(t.id, f, { nombre: f.name || `captura-${Date.now()}.png` });
      guardarTicket(r.ticket);
    } catch (e) { avisoError(e); }
  }
  S.bajar = true;
  pintar();
}

function vistaCaso(id) {
  const t = S.tickets.find(x => x.id === id);
  if (!t) {
    return [cabecera('Caso', { atras: () => ir('#/') }), h('main', { class: 'cuerpo' }, h('div', { class: 'vacio' }, icono('buscar', 28), h('p', {}, `No encontramos el caso ${id}.`)))];
  }
  const abierto = !['resuelto', 'cerrado'].includes(t.estado);
  const inArchivo = selectorArchivos({ alElegir: fs => adjuntarA(t, fs) });
  return [
    cabecera(t.id, {
      atras: () => ir('#/'),
      derecha: [
        h('span', { class: 'chip contorno' }, icono(ICONO_CANAL[t.canal], 12), nombreCanal(t.canal)),
        abierto && h('button', { class: 'btn peq', type: 'button', title: 'Videollamada con el técnico', onclick: () => video.llamar(t.id, { asunto: t.asunto, a: t.tecnico || t.equipo.nombre }) }, icono('video', 15), 'Vídeo'),
      ],
    }),
    rastro(t),
    h('main', { class: 'conv', dataset: { sk: 'conv-' + t.id, skFin: '1' } },
      h('h1', {}, t.asunto),
      t.eventos.map(e => eventoCliente(e, t)),
      t.estado === 'resuelto' && tarjetaConfirmar(t)),
    t.estado === 'cerrado'
      ? h('footer', { class: 'pie' }, h('button', { class: 'btn ancho', type: 'button', onclick: () => ir('#/nuevo/chat') }, 'Abrir un caso nuevo'))
      : h('footer', { class: 'pie' }, h('div', { class: 'compositor' },
        h('button', { class: 'btn', type: 'button', title: 'Adjuntar una foto o un archivo', 'aria-label': 'Adjuntar', onclick: () => inArchivo.click() }, icono('clip', 18)),
        inArchivo,
        h('textarea', { rows: '1', placeholder: 'Escribe un mensaje…', value: S.borrador[t.id] || '', dataset: { fk: 'msg-' + t.id }, 'aria-label': 'Mensaje',
          oninput: e => { S.borrador[t.id] = e.target.value; },
          onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarMensaje(t); } },
          onpaste: e => { const fs = [...(e.clipboardData ? e.clipboardData.files : [])]; if (fs.length) { e.preventDefault(); adjuntarA(t, fs); } } }),
        h('button', { class: 'btn primario', type: 'button', title: 'Enviar', 'aria-label': 'Enviar', onclick: () => enviarMensaje(t) }, icono('enviar', 17)))),
  ];
}

function vista() {
  const r = ruta();
  if (r.vista === 'nuevo' && S.nuevo) return vistaAlta();
  if (r.vista === 'caso') return vistaCaso(r.id);
  if (r.vista === 'casos') return vistaCasos();
  if (r.vista === 'ayuda') return vistaAyuda();
  if (r.vista === 'articulo') return vistaArticulo(r.id);
  return vistaInicio();
}

// ---- Arranque ---------------------------------------------------------------------------------------

async function iniciar() {
  try {
    await cargarArranque();
  } catch (e) {
    app.replaceChildren(h('div', { class: 'cargando' }, 'No se pudo conectar con el servidor.'));
    return;
  }
  const cajaAvisos = h('div', { id: 'avisos' });
  capas.append(cajaAvisos);
  fijarCajaAvisos(cajaAvisos);
  video = crearVideollamada({ contenedor: capas, movil: true, simular: params.get('camara') === 'simulada', escena: params.get('escena') || null });
  await entrarComo(params.get('contacto') || leerLocal('ia-contacto') || 'maria');
  window.addEventListener('hashchange', alNavegar);
  alNavegar();
  setInterval(() => { // refresca «hace X» y los plazos sin molestar a quien está escribiendo
    const a = document.activeElement;
    if (ruta().vista !== 'nuevo' && !(a && a.matches && a.matches('textarea, input'))) pintar();
  }, 30000);

  // La demo guiada controla esta pantalla cuando va incrustada.
  window.addEventListener('message', async e => {
    if (e.origin !== location.origin || !e.data || e.data.canal !== 'ia-demo') return;
    const m = e.data;
    if (m.accion === 'ver') {
      if (m.contacto && m.contacto !== S.contactoId) await entrarComo(m.contacto);
      ir(m.ticket ? '#/caso/' + m.ticket : '#/');
    } else if (m.accion === 'video-aceptar') {
      video.aceptar();
    } else if (m.accion === 'video-colgar') {
      video.colgar();
    }
  });
  if (window.parent !== window) window.parent.postMessage({ canal: 'ia-demo', accion: 'lista', quien: 'cliente' }, location.origin);
}

iniciar();
