// Pantalla de las herramientas de ticketing SIMULADAS (Jira, ServiceNow y EKTNET). Hace de
// «la otra parte» de la integración: aquí se ve lo que la app envía por API a cada una, con
// su numeración y sus nombres de campo, y desde aquí se puede escribir una nota para
// comprobar que vuelve a la app por webhook.
import { h, $, icono, repintar, espera, conectarVivo, fijarIdentidad, cuando, aviso, avisoError } from '/comun/nucleo.js';

const app = $('#app');
const API = '/sim/itsm';
const CABECERAS = { 'Content-Type': 'application/json', Authorization: 'Bearer demo-integra-asiste' };
const S = { lista: [], herramientas: [], filtro: '', sel: null, ficha: null, nota: '', q: '' };

const TIPO_ACT = { system: 'Sistema', field: 'Cambio de campo', comment: 'Comentario al cliente', work_note: 'Nota de trabajo', attachment: 'Adjunto' };
const COLOR = { jira: '#2563a8', servicenow: '#2f7d4f', ektnet: '#8a5a12' };

/** El enlace de cada caso es /ticketing/#<herramienta>/<número>. */
function seleccionDeUrl() {
  const [tool, number] = decodeURIComponent(location.hash.slice(1)).split('/');
  return tool && number ? { tool, number } : null;
}

async function pedir(ruta, opciones) {
  const r = await fetch(API + ruta, { headers: CABECERAS, ...opciones });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error((d && d.error) || 'Error ' + r.status);
  return d;
}

const rutaDe = s => `/${s.tool}/api/v1/incidents/${encodeURIComponent(s.number)}`;

async function cargar() {
  try {
    const d = await pedir('/todas/api/v1/incidents');
    S.lista = d.result;
    S.herramientas = d.herramientas;
    if (S.sel) {
      // Tras «Reiniciar datos» el incidente abierto puede haber dejado de existir.
      if (S.lista.some(i => i.tool === S.sel.tool && i.number === S.sel.number)) S.ficha = (await pedir(rutaDe(S.sel))).result;
      else { S.sel = null; S.ficha = null; history.replaceState(null, '', location.pathname); }
    }
  } catch (e) { avisoError(e); }
  pintar();
}
const recargar = espera(cargar, 250);

async function abrir(tool, number) {
  S.sel = { tool, number };
  S.nota = '';
  history.replaceState(null, '', `#${tool}/${number}`);
  try { S.ficha = (await pedir(rutaDe(S.sel))).result; } catch (e) { S.ficha = null; avisoError(e); }
  pintar();
}

async function enviarNota() {
  const texto = S.nota.trim();
  if (!texto || !S.ficha) return;
  try {
    const r = await pedir(rutaDe(S.ficha) + '/work_notes', { method: 'POST', body: JSON.stringify({ text: texto, author: 'Gestora del servicio' }) });
    S.nota = '';
    aviso(r.webhook === 'entregado' ? 'Nota guardada y enviada a Integra Asiste por webhook.' : 'Nota guardada, pero el webhook no se pudo entregar.', { tipo: r.webhook === 'entregado' ? 'ok' : 'error' });
    await cargar();
  } catch (e) { avisoError(e); }
}

const sello = (tool, nombre) => h('span', { class: 'chip', style: `background:${COLOR[tool] || '#55606e'};color:#fff` }, nombre);

function ficha() {
  const i = S.ficha;
  if (!i) return h('div', { class: 'ficha' }, h('div', { class: 'vacio' }, icono('formulario', 30), h('p', {}, 'Elige un incidente para ver lo que ha llegado desde Integra Asiste.')));
  // Los campos se enseñan con el nombre que tienen en esa herramienta: es lo que viaja por la API.
  const largos = Object.entries(i.fields).filter(([, v]) => String(v ?? '').length > 90);
  const cortos = Object.entries(i.fields).filter(([, v]) => String(v ?? '').length <= 90);
  return h('div', { class: 'ficha', dataset: { sk: 'ficha' } },
    h('h2', {}, sello(i.tool, i.toolName), ' ', h('span', { class: 'mono' }, i.number), ' · ', i.titulo),
    h('div', { class: 'campos-i' },
      cortos.map(([campo, valor]) => h('div', {}, h('span', { class: 'mono' }, campo), h('b', {}, valor === '' || valor == null ? '—' : String(valor)))),
      h('div', {}, h('span', {}, 'Abierto'), h('b', {}, cuando(i.opened_at))),
      h('div', {}, h('span', {}, 'Actualizado'), h('b', {}, cuando(i.updated_at)))),
    largos.map(([campo, valor]) => h('div', { class: 'act' }, h('small', { class: 'mono' }, campo), String(valor))),
    i.attachments.length > 0 && h('div', { style: 'margin-bottom:12px' }, h('span', { class: 'etiqueta' }, `Adjuntos (${i.attachments.length})`),
      i.attachments.map(a => h('div', {}, h('a', { href: a.url, target: '_blank', rel: 'noopener' }, icono('clip', 13), ' ', a.file_name)))),
    h('span', { class: 'etiqueta' }, `Actividad (${i.activity.length})`),
    [...i.activity].reverse().map(a => h('div', { class: 'act ' + a.type }, h('small', {}, `${TIPO_ACT[a.type] || a.type} · ${a.author} · ${cuando(a.at)}`), a.text)),
    h('label', { class: 'campo', style: 'margin-top:14px' }, h('span', {}, `Añadir una nota de trabajo desde ${i.toolName}`),
      h('textarea', { placeholder: 'Se guardará aquí y se avisará a Integra Asiste por webhook', value: S.nota, dataset: { fk: 'nota' }, oninput: e => { S.nota = e.target.value; } })),
    h('button', { class: 'btn primario', type: 'button', onclick: enviarNota }, 'Guardar nota'));
}

function pintar() {
  const q = S.q.trim().toLowerCase();
  let lista = S.filtro ? S.lista.filter(i => i.tool === S.filtro) : S.lista;
  if (q) lista = lista.filter(i => [i.number, i.caso, i.titulo, i.empresa, i.grupo].join(' ').toLowerCase().includes(q));
  const cuenta = id => S.lista.filter(i => i.tool === id).length;
  const filtro = (id, nombre, n) => h('button', { class: 'pestana' + (S.filtro === id ? ' activa' : ''), type: 'button', onclick: () => { S.filtro = id; pintar(); } }, nombre, ' ', h('span', { class: 'tenue' }, n));
  repintar(app, () => [
    h('header', { class: 'sup' },
      h('span', { class: 'logo' }, h('span', { class: 'logo-marca', style: 'background:#3d6aa5' }, icono('formulario', 15)), 'Ticketing simulado', h('small', {}, S.herramientas.map(x => x.nombre).join(' · '))),
      h('span', { class: 'crece' }),
      h('a', { class: 'enl', href: '/panel/#integracion' }, 'Estado del conector'), h('a', { class: 'enl', href: '/' }, 'Centro de demo')),
    h('div', { class: 'aviso-sim' }, icono('info', 14), ' Esto no es Integra Asiste: son simuladores que hacen de herramientas de ticketing externas. Cada cliente trabaja con la suya, con su numeración y sus nombres de campo. Imitan el vocabulario de cada herramienta, no su API real. Todo lo que ves aquí ha llegado por la API del conector.'),
    h('div', { class: 'zona-i' },
      h('div', {},
        h('div', { class: 'pestanas', style: 'margin-bottom:10px' },
          filtro('', 'Todas', S.lista.length), S.herramientas.map(x => filtro(x.id, x.nombre, cuenta(x.id)))),
        h('input', { type: 'search', placeholder: 'Buscar por número, caso, cliente o grupo', value: S.q, dataset: { fk: 'q' }, style: 'margin-bottom:10px', oninput: e => { S.q = e.target.value; pintar(); } }),
        h('div', { class: 'tabla-caja' }, h('table', { class: 't' },
          h('thead', {}, h('tr', {}, ['Número', 'Descripción', 'Empresa', 'Grupo de asignación', 'Estado', 'Actualizado'].map(x => h('th', {}, x)))),
          h('tbody', {}, lista.length ? lista.map(i => h('tr', { class: 'fila-i' + (S.sel && i.tool === S.sel.tool && i.number === S.sel.number ? ' sel' : ''), onclick: () => abrir(i.tool, i.number) },
            h('td', { class: 'mono', style: 'white-space:nowrap' }, i.number, h('div', { class: 'tenue' }, `${i.toolName} · ${i.caso}`)),
            h('td', {}, i.titulo), h('td', {}, i.empresa),
            h('td', {}, i.grupo, h('div', { class: 'tenue', style: 'font-size:12px' }, 'Nivel ' + i.nivel)),
            h('td', {}, i.estado), h('td', { style: 'white-space:nowrap' }, cuando(i.updated_at))))
            : h('tr', {}, h('td', { colspan: 6, class: 'tenue' }, 'Ningún incidente coincide.')))))),
      ficha()),
  ]);
}

S.sel = seleccionDeUrl();
window.addEventListener('hashchange', () => { const s = seleccionDeUrl(); if (s && (!S.sel || s.tool !== S.sel.tool || s.number !== S.sel.number)) abrir(s.tool, s.number); });
fijarIdentidad({ rol: 'agente', id: 'observador-itsm' });
conectarVivo({ alRecibir: m => { if (m.t === 'itsm' || m.t === 'reinicio') recargar(); }, alConectar: cargar });
