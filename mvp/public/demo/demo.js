// Demo guiada: recorre los cuatro flujos del reto paso a paso. A la izquierda el guion; en el
// centro el móvil del cliente y a la derecha la consola del técnico, las dos pantallas reales.
// Cada paso llama a la API (los mismos guiones que ejecuta `npm test`) y las pantallas se
// actualizan solas, en tiempo real. También se puede tocar cualquiera de las dos a mano.
import { h, $, icono, repintar, cargarArranque, CFG, etiquetaEquipo, aviso, avisoError } from '/comun/nucleo.js';
import { FLUJOS, crearApi, agente } from './guiones.js';

const app = $('#app');
const api = crearApi('');
const pausa = ms => new Promise(r => setTimeout(r, ms));
const params = new URLSearchParams(location.search);

const E = {
  flujo: FLUJOS.some(f => f.id === params.get('flujo')) ? params.get('flujo') : 'A',
  paso: 0, m: {}, resultados: [], ocupado: false, auto: false, error: '', fin: null,
  camaraReal: false,
  listas: { cliente: false, tecnico: false },
};

let marcoCliente = null, marcoTecnico = null;
const flujo = () => FLUJOS.find(f => f.id === E.flujo);

function urlCliente(contacto) {
  const q = new URLSearchParams({ embed: '1', contacto });
  if (!E.camaraReal) { q.set('camara', 'simulada'); q.set('escena', '/demo-assets/foto-router.svg'); }
  return '/cliente/?' + q;
}
function urlTecnico(ag) {
  const q = new URLSearchParams({ embed: '1', agente: ag });
  if (!E.camaraReal) q.set('camara', 'simulada');
  return '/tecnico/?' + q;
}

const decir = (marco, mensaje) => { if (marco && marco.contentWindow) marco.contentWindow.postMessage({ canal: 'ia-demo', ...mensaje }, location.origin); };

/** Pone en las dos pantallas a las personas del paso y abre el caso. */
function enfocar(ver) {
  if (!ver) return;
  decir(marcoCliente, { accion: 'ver', contacto: ver.contacto, ticket: E.m.ticketId || null });
  decir(marcoTecnico, { accion: 'ver', agente: ver.agente, ticket: E.m.ticketId || null });
}

async function esperarPantallas() {
  for (let i = 0; i < 60 && !(E.listas.cliente && E.listas.tecnico); i++) await pausa(100);
}

const ui = {
  async videoLlamar() {
    decir(marcoTecnico, { accion: 'video-llamar' });
    await pausa(2600);
    decir(marcoCliente, { accion: 'video-aceptar' });
    await pausa(3200);
  },
  async videoCapturarYColgar() {
    decir(marcoTecnico, { accion: 'video-capturar' });
    await pausa(2200);
    decir(marcoTecnico, { accion: 'video-colgar' });
    await pausa(900);
  },
};

async function siguiente() {
  const f = flujo();
  if (E.ocupado || E.paso >= f.pasos.length) return;
  const paso = f.pasos[E.paso];
  E.ocupado = true;
  E.error = '';
  pintar();
  try {
    await esperarPantallas();
    enfocar(paso.ver);
    await pausa(350);
    E.resultados[E.paso] = await paso.hacer({ api, m: E.m, ui });
    enfocar(paso.ver);
    E.paso++;
    if (E.paso >= f.pasos.length) await resumir();
  } catch (e) {
    E.error = e.message;
    E.auto = false;
  }
  E.ocupado = false;
  pintar();
  const actual = $('.pasos-g li.actual', app) || $('.pasos-g li:last-child', app);
  if (actual) actual.scrollIntoView({ block: 'nearest' });
}

async function todo() {
  E.auto = true;
  pintar();
  while (E.auto && E.paso < flujo().pasos.length) {
    await siguiente();
    if (E.auto && E.paso < flujo().pasos.length) await pausa(1700);
  }
  E.auto = false;
  pintar();
}

async function resumir() {
  try {
    const t = await api.pedir(agente('laura'), 'GET', '/api/tickets/' + E.m.ticketId);
    E.fin = {
      id: t.id, externo: t.externo ? t.externo.id : null,
      ruta: ['Cliente', ...t.ruta.map(r => etiquetaEquipo(r.equipo)), 'Resuelto'],
      evidencias: t.evidencias.length, saltos: t.eventos.filter(e => e.tipo === 'escalado').length, entradas: t.eventos.length,
    };
  } catch { E.fin = null; }
}

function elegir(id) {
  if (E.ocupado) return;
  E.flujo = id; E.paso = 0; E.m = {}; E.resultados = []; E.error = ''; E.fin = null; E.auto = false;
  history.replaceState(null, '', '?flujo=' + id);
  const f = flujo();
  enfocar(f.pasos[0].ver);
  pintar();
}

async function reiniciar() {
  if (E.ocupado) return;
  try {
    await api.pedir(null, 'POST', '/api/demo/reiniciar', {});
    aviso('Datos de la demo restablecidos.', { tipo: 'ok' });
    elegir(E.flujo);
  } catch (e) { avisoError(e); }
}

function recargarPantallas() {
  E.listas = { cliente: false, tecnico: false };
  const v = flujo().pasos[Math.min(E.paso, flujo().pasos.length - 1)].ver;
  marcoCliente.src = urlCliente(v.contacto);
  marcoTecnico.src = urlTecnico(v.agente);
}

function guion() {
  const f = flujo();
  const terminado = E.paso >= f.pasos.length;
  return h('aside', { class: 'guion' },
    h('div', { class: 'guion-cab' },
      h('h1', {}, `Flujo ${f.id} · ${f.titulo}`),
      h('div', { class: 'camino' }, f.recorrido.map((c, i) => [i > 0 && icono('derecha', 12), h('span', { class: 'chip contorno' }, c)])),
      h('p', {}, f.resumen)),
    h('ol', { class: 'pasos-g', dataset: { sk: 'pasos' } }, f.pasos.map((p, i) => {
      const estado = i < E.paso ? 'hecho' : i === E.paso ? 'actual' : 'pendiente';
      return h('li', { class: estado },
        h('span', { class: 'n' }, estado === 'hecho' ? icono('check', 13) : i + 1),
        h('span', { class: 'quien' }, p.quien), h('b', {}, p.titulo),
        estado !== 'pendiente' && h('div', { class: 'detalle' }, p.detalle),
        estado !== 'pendiente' && h('div', { class: 'demuestra' }, p.demuestra.map(d => h('span', { class: 'chip marca' }, d))),
        estado === 'hecho' && E.resultados[i] && h('div', { class: 'res' }, icono('check', 12), E.resultados[i]),
        estado === 'hecho' && p.ver.panel && h('a', { class: 'btn peq', style: 'margin-top:6px', href: '/panel/#' + p.ver.panel, target: '_blank', rel: 'noopener' }, icono('externo', 13), 'Ver la regla en el panel'));
    })),
    h('div', { class: 'guion-pie' },
      E.error && h('div', { class: 'error' }, icono('alerta', 14), ' ', E.error),
      terminado && E.fin && h('div', { class: 'fin-flujo' },
        h('b', {}, `Flujo ${f.id} completado con un único ticket (${E.fin.id})`),
        E.fin.ruta.join(' → '),
        h('div', { class: 'tenue', style: 'margin-top:4px' }, [
          E.fin.saltos === 0 ? 'Sin escalar' : E.fin.saltos === 1 ? '1 escalado con su motivo' : `${E.fin.saltos} escalados, cada uno con su motivo`,
          E.fin.evidencias === 1 ? '1 evidencia' : E.fin.evidencias > 1 ? `${E.fin.evidencias} evidencias` : null,
          `${E.fin.entradas} entradas de historial`,
        ].filter(Boolean).join(' · ')),
        h('div', { class: 'enlaces' },
          E.fin.externo && h('a', { class: 'btn peq', href: '/ticketing/#' + E.fin.externo, target: '_blank', rel: 'noopener' }, icono('enlace', 13), E.fin.externo + ' en ticketing'),
          h('a', { class: 'btn peq', href: '/panel/', target: '_blank', rel: 'noopener' }, icono('barras', 13), 'Panel'))),
      terminado
        ? h('div', { class: 'fila' },
          h('button', { class: 'btn', type: 'button', onclick: () => elegir(E.flujo) }, icono('recargar', 15), 'Repetir'),
          FLUJOS.findIndex(x => x.id === E.flujo) < FLUJOS.length - 1 && h('button', { class: 'btn primario crece', type: 'button', onclick: () => elegir(FLUJOS[FLUJOS.findIndex(x => x.id === E.flujo) + 1].id) }, 'Siguiente flujo', icono('flecha', 15)))
        : h('div', { class: 'fila' },
          h('button', { class: 'btn primario crece', type: 'button', id: 'btn-sig', disabled: E.ocupado, onclick: siguiente }, icono('play', 13), E.ocupado ? 'En marcha…' : E.paso === 0 ? 'Empezar' : 'Siguiente paso'),
          E.auto ? h('button', { class: 'btn', type: 'button', onclick: () => { E.auto = false; pintar(); } }, 'Parar')
            : h('button', { class: 'btn', type: 'button', disabled: E.ocupado, title: 'Recorre todos los pasos seguidos', onclick: todo }, 'Todo seguido')),
      h('label', { title: 'Con dos pantallas en un mismo equipo, la cámara simulada evita conflictos. Desmárcalo para usar la cámara real.' },
        h('input', { type: 'checkbox', checked: !E.camaraReal, disabled: E.ocupado, onchange: e => { E.camaraReal = !e.target.checked; recargarPantallas(); } }), 'Usar cámara simulada en la videollamada')));
}

function pintar() {
  const zonaGuion = $('#zona-guion', app);
  if (zonaGuion) repintar(zonaGuion, guion);
  const barra = $('#zona-flujos', app);
  if (barra) {
    barra.replaceChildren(...FLUJOS.map(f => h('button', { type: 'button', class: f.id === E.flujo ? 'activo' : '', disabled: E.ocupado, onclick: () => elegir(f.id) }, h('b', {}, f.id), f.titulo)));
  }
}

async function iniciar() {
  try { await cargarArranque(); } catch { app.replaceChildren(h('div', { class: 'cargando' }, 'No se pudo conectar con el servidor.')); return; }
  const v = flujo().pasos[0].ver;
  // Los marcos se crean una sola vez: dentro están las dos aplicaciones reales, con su conexión en vivo.
  marcoCliente = h('iframe', { title: 'App del cliente', src: urlCliente(v.contacto), allow: 'camera; microphone; display-capture' });
  marcoTecnico = h('iframe', { title: 'Consola del técnico', src: urlTecnico(v.agente), allow: 'camera; microphone; display-capture' });
  window.addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data || e.data.canal !== 'ia-demo' || e.data.accion !== 'lista') return;
    E.listas[e.data.quien] = true;
  });
  app.replaceChildren(
    h('header', { class: 'sup' },
      h('a', { class: 'logo', href: '/' }, h('span', { class: 'logo-marca' }, icono('logo', 15)), CFG.marca.nombre, h('small', {}, 'Demo guiada')),
      h('div', { class: 'flujos-t', id: 'zona-flujos' }),
      h('span', { class: 'crece' }),
      h('button', { class: 'btn peq', type: 'button', onclick: reiniciar }, icono('recargar', 14), 'Reiniciar datos'),
      h('a', { class: 'enl', href: '/panel/', target: '_blank', rel: 'noopener' }, 'Panel'),
      h('a', { class: 'enl', href: '/ticketing/', target: '_blank', rel: 'noopener' }, 'Ticketing'),
      h('a', { class: 'enl', href: '/' }, 'Centro de demo')),
    h('div', { class: 'escena' },
      h('div', { id: 'zona-guion', style: 'display:contents' }),
      h('div', { class: 'col-movil' }, h('div', { class: 'rotulo-c' }, 'Lo que ve el cliente en su móvil'), h('div', { class: 'telefono' }, marcoCliente)),
      h('div', { class: 'col-consola' }, h('div', { class: 'rotulo-c' }, 'Lo que ve el técnico en su consola'), marcoTecnico)));
  pintar();
}

iniciar();
