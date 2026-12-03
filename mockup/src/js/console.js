// Consola del técnico: equipos, cola, detalle del ticket e historial.

function renderConsole() {
  let body;
  if (ui.ctab === 'kb') body = conKb();
  else if (ui.ctab === 'rules') body = conRules();
  else if (ui.ctab === 'integ') body = conInteg();
  else body = '<div class="cmain' + (ui.selected && T(ui.selected) ? ' sel' : '') + '">' + conList() + conDetail(T(ui.selected)) + '</div>';
  return '<div class="console">' + conRail() + body + conVideo() + conToast() + '</div>';
}

function conRail() {
  const me = TEAMS[ui.role];
  const nav = (id, icon, label) => '<button class="rail-nav' + (ui.ctab === id ? ' on' : '') + '" data-act="ctab" data-tab="' + id + '" title="' + label + '">' + ICON(icon, 15) + label + '</button>';
  return '<aside class="rail">' +
    '<div class="rail-me"><span class="avatar lvl' + me.level + '">' + initials(me.agent) + '</span><div><b>' + esc(me.agent) + '</b><span>' + teamShort(ui.role) + '</span></div></div>' +
    '<div class="rail-h">Equipos<em>ver como</em></div>' +
    TEAM_ORDER.map(id => {
      const m = TEAMS[id], n = queueOf(id).length;
      return '<button class="rail-team' + (ui.role === id && ui.ctab === 'queue' ? ' on' : '') + '" data-act="role" data-team="' + id + '" title="' + m.name + ' · N' + m.level + ' · ' + m.dept + '"><i class="dot lvl' + m.level + '"></i><span><b>' + m.name + '</b><em>N' + m.level + ' · ' + m.dept + '</em></span><b class="count' + (n ? '' : ' zero') + '">' + n + '</b></button>';
    }).join('') +
    '<div class="rail-h">Herramientas</div>' +
    nav('all', 'list', 'Todos los casos') + nav('kb', 'book', 'Base de conocimiento') + nav('rules', 'rules', 'Reglas de escalado') + nav('integ', 'link', 'Integraciones') +
    '</aside>';
}

function conList() {
  const all = ui.ctab === 'all';
  const items = (all ? db.tickets.slice() : db.tickets.filter(t => t.team === ui.role))
    .sort((a, b) => (a.status === b.status ? b.updatedAt - a.updatedAt : a.status === 'open' ? -1 : 1));
  const open = items.filter(t => t.status === 'open').length;
  return '<div class="tlist" data-scroll="tlist"><div class="tlist-h"><b>' + (all ? 'Todos los casos' : 'Cola · ' + teamShort(ui.role)) + '</b><span>' + plural(open, 'abierto', 'abiertos') + '</span></div>' +
    (items.length ? items.map(t => {
      const hops = statsOf(t).hops;
      return '<button class="titem' + (ui.selected === t.id ? ' on' : '') + (t.status === 'resolved' ? ' res' : '') + '" data-act="sel" data-id="' + t.id + '">' +
        '<div class="titem-top"><span class="mono">' + t.id + '</span><span class="prio ' + t.priority.toLowerCase() + '">' + t.priority + '</span>' + (t.status === 'resolved' ? '<span class="chip chip-ok">Resuelto</span>' : '') + '<span class="grow"></span><span class="muted">' + ago(t.updatedAt) + '</span></div>' +
        '<div class="titem-t">' + esc(t.title) + '</div>' +
        '<div class="titem-b">' + ICON(CHANNELS[t.channel].icon, 12) + '<span>' + esc(CLIENTS[t.client].name) + '</span>' +
        (all ? '<span class="chip chip-lvl' + TEAMS[t.team].level + '">' + teamShort(t.team) + '</span>' : '') +
        (hops ? '<span class="hops" title="Saltos de escalado">' + ICON('escalate', 11) + hops + '</span>' : '') + '</div></button>';
    }).join('') : '<div class="empty sm">' + ICON('checkc', 22) + 'Cola vacía</div>') + '</div>';
}

function journey(t) {
  const p = pathOf(t), res = t.status === 'resolved';
  let h = '<div class="journey"><span class="jn jn-client">' + ICON('user', 12) + '<b>Cliente</b></span>';
  p.forEach((hop, i) => {
    const m = TEAMS[hop.team], cur = !res && i === p.length - 1;
    h += '<i class="jar" title="' + esc(hop.reason || 'Entrada por ' + CHANNELS[t.channel].name) + '">' + ICON('right', 13) + '</i>' +
      '<span class="jn lvl' + m.level + (cur ? ' cur' : '') + '"><b>' + m.name + ' · N' + m.level + '</b><em>' + m.dept + '</em></span>';
  });
  return h + '<i class="jar">' + ICON('right', 13) + '</i><span class="jn ' + (res ? 'ok' : 'todo') + '">' + ICON('check', 12) + '<b>Resuelto</b></span></div>';
}

function conDetail(t) {
  if (!t) return '<div class="tdetail"><div class="empty">' + ICON('inbox', 28) + '<b>Selecciona un caso</b><span>Verás su historial completo, evidencias y la propuesta de las reglas.</span></div></div>';
  const c = CLIENTS[t.client], own = t.team === ui.role, open = t.status === 'open', can = own && open, s = statsOf(t);
  const status = !open ? '<span class="chip chip-ok">Resuelto</span>' : s.hops ? '<span class="chip chip-lvl' + TEAMS[t.team].level + '">Escalado</span>' : '<span class="chip chip-lvl1">En curso</span>';
  let actions;
  if (can) actions = '<button class="btn btn-ok" data-act="res-open" data-id="' + t.id + '">' + ICON('check') + 'Resolver</button><button class="btn btn-primary" data-act="esc-open" data-id="' + t.id + '">' + ICON('escalate') + 'Escalar</button><button class="btn" data-act="v-start" data-id="' + t.id + '">' + ICON('video') + 'Vídeo</button>';
  else if (open) actions = '<button class="btn" data-act="role-go" data-team="' + t.team + '" data-id="' + t.id + '">' + ICON('eye') + 'Ver como ' + teamShort(t.team) + '</button>';
  else actions = t.rating ? '<span class="stars">' + [1, 2, 3, 4, 5].map(n => '<i class="' + (n <= t.rating ? 'on' : '') + '">' + ICON('star', 14) + '</i>').join('') + '</span>' : '';
  const banner = s.hops ? '<div class="inherit">' + ICON('layers', 15) + '<span><b>Llega con todo su contexto:</b> ' + plural(s.events, 'evento', 'eventos') + ' · ' + plural(s.evidence, 'evidencia', 'evidencias') + ' · ' + plural(s.notes, 'nota interna', 'notas internas') + ' · ' + plural(s.hops, 'escalado', 'escalados') + '. <em>El cliente no ha repetido nada.</em></span></div>' : '';
  const fbtn = (id, label) => '<button class="' + (ui.filter === id ? 'on' : '') + '" data-act="filter" data-f="' + id + '">' + label + '</button>';
  const shown = t.events.filter(e => ui.filter === 'all' || (ui.filter === 'talk' && (e.kind === 'created' || e.kind === 'msg')) || (ui.filter === 'esc' && (e.kind === 'escalation' || e.kind === 'reclass' || e.kind === 'resolved')) || (ui.filter === 'notes' && e.kind === 'note'));
  const tlKey = t.id + ':' + t.createdAt, seen = TLSEEN[tlKey]; // tras un reinicio el identificador se repite: la hora de alta lo distingue
  TLSEEN[tlKey] = t.events.length;
  const tlHtml = e => { const h = tlEvent(t, e); return seen !== undefined && t.events.indexOf(e) >= seen ? h.replace('class="tl ', 'class="tl new ') : h; };
  return '<div class="tdetail">' +
    '<div class="td-head">' +
    '<div class="td-row"><button class="linkbtn back" data-act="desel">' + ICON('cleft', 14) + 'Cola</button><span class="mono big">' + t.id + '</span>' +
    '<span class="chip chip-sync" title="Sincronizado con la herramienta de ticketing">' + ICON('link', 11) + t.ext + '<span class="sync-txt"> · sincronizado</span></span><span class="prio ' + t.priority.toLowerCase() + '">' + t.priority + '</span>' + status +
    '<span class="grow"></span><div class="td-actions">' + actions + '</div></div>' +
    '<h2>' + esc(t.title) + '</h2>' +
    '<div class="td-meta"><b>' + esc(c.name) + '</b> · ' + esc(t.contact) + ' · ' + ICON(CHANNELS[t.channel].icon, 12) + CHANNELS[t.channel].name + ' · ' + SERVICES[t.service].name + ' · ' + TYPES[t.type] + ' · abierto ' + when(t.createdAt) + '</div>' +
    journey(t) + banner + '</div>' +
    '<div class="td-body"><div class="td-main">' +
    '<div class="td-filters"><div class="seg sm">' + fbtn('all', 'Historial completo') + fbtn('talk', 'Conversación') + fbtn('esc', 'Escalados') + fbtn('notes', 'Notas') + '</div></div>' +
    '<div class="timeline" data-scroll="tl-' + t.id + '-' + ui.filter + '" data-bottom="1" data-count="' + shown.length + '">' + (shown.map(tlHtml).join('') || '<div class="empty sm">Nada que mostrar con este filtro.</div>') + '</div>' +
    (can ? conComposer(t) : '') + '</div>' +
    '<aside class="td-side" data-scroll="side">' + (can ? sideRule(t) : '') + sideKb(t, can) + sideEvidence(t) + sideClient(t, c) + '</aside></div></div>';
}

const TLSEEN = {}; // eventos ya pintados por ticket, para animar solo los nuevos

function evChip(t, id) {
  const e = t.evidence.find(x => x.id === id);
  return e ? '<button class="evchip" data-act="ev-open" data-id="' + t.id + '" data-ev="' + e.id + '">' + ICON('clip', 11) + esc(e.name) + '</button>' : '';
}

function tlEvent(t, e) {
  const time = '<time>' + when(e.at) + '</time>';
  if (e.kind === 'created') return '<div class="tl tl-msg client"><div class="tl-h">' + ICON(CHANNELS[t.channel].icon, 13) + '<b>' + esc(e.by) + '</b> abrió el caso por ' + chanLow(t.channel) + time + '</div><p>' + esc(e.text) + '</p>' + ((e.evIds || []).length ? '<div class="evchips">' + e.evIds.map(id => evChip(t, id)).join('') + '</div>' : '') + '</div>';
  if (e.kind === 'assigned') return '<div class="tl tl-sys">' + ICON('user', 12) + '<span>' + esc(e.by) + ' (' + teamShort(e.team) + ') toma el caso</span>' + time + '</div>';
  if (e.kind === 'msg') return '<div class="tl tl-msg ' + (e.side === 'client' ? 'client' : 'tech') + '"><div class="tl-h">' + ICON('chat', 13) + '<b>' + esc(e.by) + '</b>' + (e.side === 'tech' ? ' respondió al cliente' : ' escribió') + time + '</div><p>' + esc(e.text) + '</p></div>';
  if (e.kind === 'note') return '<div class="tl tl-note"><div class="tl-h">' + ICON('lock', 13) + '<b>Nota interna</b> · ' + esc(e.by) + ' · ' + teamShort(e.team) + time + '</div><p>' + esc(e.text) + '</p></div>';
  if (e.kind === 'kb') return '<div class="tl tl-sys">' + ICON('book', 12) + '<span>' + esc(e.by) + ({ tried: ' probó sin éxito ', sent: ' envió al cliente ', applied: ' aplicó ' }[e.result]) + '<b>' + e.kbId + '</b> · ' + esc(kbById(e.kbId).title) + '</span>' + time + '</div>';
  if (e.kind === 'evidence') return '<div class="tl tl-sys">' + ICON('clip', 12) + '<span>' + esc(e.by) + ' adjuntó ' + (e.evIds || []).map(id => evChip(t, id)).join(' ') + '</span>' + time + '</div>';
  if (e.kind === 'reclass') return '<div class="tl tl-sys strong">' + ICON('flag', 12) + '<span>' + esc(e.by) + ' reclasificó el caso: ' + TYPES[e.from] + ' → <b>' + TYPES[e.to] + '</b></span>' + time + '</div>';
  if (e.kind === 'video') return '<div class="tl tl-sys">' + ICON('video', 12) + '<span>Videollamada de asistencia con el cliente · ' + mmss(e.secs) + (e.shots ? ' · ' + plural(e.shots, 'captura guardada', 'capturas guardadas') : '') + '</span>' + time + '</div>';
  if (e.kind === 'resolved') return '<div class="tl tl-ok"><div class="tl-h">' + ICON('checkc', 13) + '<b>Resuelto</b> por ' + esc(e.by) + ' · ' + teamShort(e.team) + time + '</div><p>' + esc(e.text) + '</p>' + (e.kbId ? '<div class="evchips"><span class="evchip">' + ICON('book', 11) + 'Artículo aplicado: ' + e.kbId + '</span></div>' : '') + '</div>';
  if (e.kind === 'escalation') {
    const a = TEAMS[e.from], b = TEAMS[e.to], r = RULES.find(x => x.id === e.rule);
    const ruleTxt = !r ? 'Sin regla aplicable: destino elegido por el técnico'
      : e.override ? '<span class="warn">Destino corregido por el técnico</span> · la regla ' + r.id + ' proponía ' + teamShort(e.proposed)
      : r.id + ' · ' + r.dim + ' = ' + r.cond;
    return '<div class="tl tl-esc"><div class="tl-h">' + ICON('escalate', 13) + '<b>Escalado</b>' + time + '</div>' +
      '<div class="esc-route"><span class="jn lvl' + a.level + '"><b>' + teamShort(e.from) + '</b><em>' + a.dept + '</em></span><i class="jar">' + ICON('right', 14) + '</i><span class="jn lvl' + b.level + '"><b>' + teamShort(e.to) + '</b><em>' + b.dept + '</em></span></div>' +
      '<dl><dt>Quién</dt><dd>' + esc(e.by) + ' · ' + teamShort(e.from) + '</dd><dt>A quién</dt><dd>' + teamLong(e.to) + ' (' + b.dept + ')</dd><dt>Por qué</dt><dd>' + esc(e.reason) + '</dd><dt>Regla</dt><dd>' + ruleTxt + '</dd>' +
      ((e.kbTried || []).length ? '<dt>KB probada</dt><dd>' + e.kbTried.join(', ') + ' · sin éxito</dd>' : '') + '</dl></div>';
  }
  return '';
}

function conComposer(t) {
  const internal = ui.compose === 'internal', sc = t.script && t.script[ui.role];
  const hint = sc && (internal ? sc.note : sc.msg);
  return '<div class="composer' + (internal ? ' internal' : '') + '">' +
    (hint ? '<div class="composer-top"><button class="linkbtn" data-act="c-suggest">' + ICON('zap', 12) + 'Usar texto de ejemplo</button></div>' : '') +
    '<div class="composer-row"><div class="seg sm"><button class="' + (internal ? '' : 'on') + '" data-act="compose" data-mode="public">Al cliente</button><button class="' + (internal ? 'on' : '') + '" data-act="compose" data-mode="internal">' + ICON('lock', 11) + 'Nota interna</button></div>' +
    '<textarea rows="1" data-model="c.text" data-enter="c-send" placeholder="' + (internal ? 'Solo lo ve Integra…' : 'Responder al cliente…') + '" title="' + (internal ? 'Solo lo verán los equipos de Integra' : 'El cliente lo verá en la app y por su canal') + '">' + esc(ui.model['c.text'] || '') + '</textarea><button class="btn btn-primary" data-act="c-send" title="Enviar">' + ICON('send') + '</button></div></div>';
}

function sideRule(t) {
  const r = propose(t);
  return '<div class="card"><div class="card-h">' + ICON('rules', 14) + 'Si hay que escalar</div>' +
    (r ? '<div class="prop"><span class="rule-id">' + r.id + '</span><div><b>' + teamShort(r.to) + '</b><em>' + TEAMS[r.to].dept + '</em><p>' + r.dim + ' = ' + r.cond + '</p></div></div>'
       : '<p class="muted sm">Ninguna regla aplica desde este nivel. El técnico elige el destino.</p>') +
    '<p class="muted sm">Las reglas proponen; tú decides el destino final.</p></div>';
}

function sideKb(t, can) {
  const sug = kbFor(t);
  const label = { tried: 'Probado · no resolvió', sent: 'Enviado al cliente', applied: 'Aplicado' };
  return '<div class="card"><div class="card-h">' + ICON('book', 14) + 'Base de conocimiento<em>' + sug.length + ' sugerencias</em></div>' +
    (sug.length ? sug.map(x => '<button class="kbi" data-act="kb-open" data-kb="' + x.a.id + '" data-id="' + t.id + '"><div><b>' + esc(x.a.title) + '</b><span>' + x.a.id + ' · resolvió ' + x.a.solved + ' casos' + (t.kb[x.a.id] ? ' · <i class="st-' + t.kb[x.a.id] + '">' + label[t.kb[x.a.id]] + '</i>' : '') + '</span></div><span class="match">' + x.score + '%</span></button>').join('')
      : '<p class="muted sm">Sin artículos parecidos.</p>') + '</div>';
}

function sideEvidence(t) {
  return '<div class="card"><div class="card-h">' + ICON('clip', 14) + 'Evidencias<em>' + t.evidence.length + '</em></div>' +
    (t.evidence.length ? '<div class="evgrid">' + t.evidence.map(e => '<button class="evt" data-act="ev-open" data-id="' + t.id + '" data-ev="' + e.id + '" title="' + esc(e.name) + '">' + evThumb(e) + '<span>' + (e.side === 'cliente' ? 'Cliente' : esc(e.by.split(' ')[0])) + '</span></button>').join('') + '</div><p class="muted sm">Viajan con el ticket en cada salto.</p>'
      : '<p class="muted sm">El cliente no ha adjuntado nada todavía.</p>') + '</div>';
}

function sideClient(t, c) {
  return '<div class="card"><div class="card-h">' + ICON('users', 14) + 'Cliente</div><dl class="kv"><dt>Empresa</dt><dd>' + esc(c.name) + '</dd><dt>Contacto</dt><dd>' + esc(c.contact) + ' · ' + c.role + '</dd><dt>Contrato</dt><dd>' + c.contract + ' · SLA ' + c.sla + '</dd><dt>Servicios</dt><dd>' + c.services.map(s => SERVICES[s].name).join(', ') + '</dd><dt>Ticketing</dt><dd class="mono">' + t.ext + '</dd></dl></div>';
}

function conToast() {
  const o = ui.toast;
  if (!o) return '';
  return '<div class="ctoast' + once('toast' + o.n) + '">' + ICON('checkc', 16) + '<span>' + esc(o.text) + '</span>' + (o.team ? '<button class="btn btn-sm btn-light" data-act="role-go" data-team="' + o.team + '" data-id="' + o.id + '">Ver como ' + teamShort(o.team) + '</button>' : '') + '<button class="iconbtn" data-act="toast-x">' + ICON('x', 14) + '</button></div>';
}

/* ---------- acciones ---------- */
function focusConsole(team, id) { ui.role = team; ui.ctab = 'queue'; ui.selected = id; ui.filter = 'all'; ui.model['c.text'] = ''; }
function toast(text, team, id) {
  ui.toast = { text, team: team || null, id: id || null, n: Date.now() };
  const n = ui.toast.n;
  setTimeout(() => { if (ui.toast && ui.toast.n === n) { ui.toast = null; render(); } }, 9000);
}
Object.assign(ACTIONS, {
  'role': d => { const q = queueOf(d.team); focusConsole(d.team, q.length ? q.sort((a, b) => b.updatedAt - a.updatedAt)[0].id : null); render(); },
  'role-go': d => { focusConsole(d.team, d.id); ui.toast = null; render(); },
  'ctab': d => { ui.ctab = d.tab; render(); },
  'sel': d => { ui.selected = d.id; ui.filter = 'all'; ui.model['c.text'] = ''; render(); },
  'desel': () => { ui.selected = null; render(); },
  'filter': d => { ui.filter = d.f; render(); },
  'compose': d => { ui.compose = d.mode; render(); },
  'toast-x': () => { ui.toast = null; render(); },
  'c-suggest': () => { const t = T(ui.selected), sc = t.script[ui.role]; ui.model['c.text'] = ui.compose === 'internal' ? sc.note : sc.msg; render(); },
  'c-send': () => {
    const t = T(ui.selected), text = (ui.model['c.text'] || '').trim();
    if (!t || !text) return;
    if (ui.compose === 'internal') addNote(t, ui.role, text); else addMessage(t, 'tech', text, ui.role);
    ui.model['c.text'] = ''; commit();
  },
});
