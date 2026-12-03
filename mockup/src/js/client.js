// App del cliente (marco de móvil).
const ACTIONS = {};

function evThumb(e) {
  const src = e.id ? BLOBS[e.id] : e.src;
  if (src) return '<img class="art" src="' + src + '" alt="">';
  return ART[e.kind] || ART.doc;
}
function draftEv(e) { return typeof e === 'string' ? EV_SAMPLES[e] : e; }
function clientStatus(t) {
  if (t.status === 'resolved') return { label: 'Resuelto', cls: 'ok' };
  const lvl = TEAMS[t.team].level;
  return { label: lvl === 1 ? 'En curso' : 'Con especialista', cls: 'lvl' + lvl };
}
function miniPath(t) {
  return '<div class="mini">' + pathOf(t).map(h => '<i class="lvl' + TEAMS[h.team].level + '"></i>').join('') +
    '<i class="' + (t.status === 'resolved' ? 'ok' : 'todo') + '"></i></div>';
}

function renderPhone() {
  const p = ui.phone, v = db.video && T(db.video.ticketId) && T(db.video.ticketId).client === ME ? db.video : null;
  let body = '', tabs = true;
  if (p.screen === 'new') { body = phNew(); tabs = false; }
  else if (p.screen === 'case' && T(p.ticketId)) { body = phCase(T(p.ticketId)); tabs = false; }
  else if (p.screen === 'done') { body = phDone(); tabs = false; }
  else if (p.screen === 'article') { body = phArticle(); tabs = false; }
  else if (p.tab === 'cases') body = phCases();
  else if (p.tab === 'help') body = phHelp();
  else body = phHome();
  const tabBtn = (id, icon, label) => '<button class="' + (p.tab === id ? 'on' : '') + '" data-act="ph-tab" data-tab="' + id + '">' + ICON(icon, 20) + '<span>' + label + '</span></button>';
  return '<div class="phone">' +
    '<div class="phone-top"><span class="mono">' + hhmm(Date.now()) + '</span><i class="island"></i><span class="ps">' + ICON('wifi', 13) + '<b class="batt"></b></span></div>' +
    '<div class="phone-screen" data-scroll="phone-' + p.screen + '-' + p.tab + '-' + p.ctab + '">' + body + '</div>' +
    (tabs ? '<nav class="phone-tabs">' + tabBtn('home', 'home', 'Inicio') + tabBtn('cases', 'inbox', 'Mis casos') + tabBtn('help', 'book', 'Ayuda') + '</nav>' : '') +
    phPush() + (p.overlay ? phCalling() : '') + (v ? phVideo(v, T(v.ticketId)) : '') +
    '</div>';
}

function phPush() {
  const n = db.push;
  if (!n || n.at <= ui.pushSeen || Date.now() - n.at > 7000) return '';
  return '<button class="ph-push' + once('push' + n.at) + '" data-act="ph-open" data-id="' + n.ticketId + '"><span class="ph-push-i">' + ICON('bell', 15) + '</span><span><b>Integra · ahora</b>' + esc(n.text) + '</span></button>';
}

function phHome() {
  const c = CLIENTS[ME], open = myTickets().filter(t => t.status === 'open');
  const chans = ['chat', 'telefono', 'video', 'whatsapp', 'email'];
  return '<div class="ph-pad">' +
    '<div class="ph-hello"><div><div class="ph-hi">Hola, ' + esc(c.contact.split(' ')[0]) + '</div><div class="ph-sub">' + esc(c.name) + ' · ' + c.contract + '</div></div><span class="avatar av-client">' + initials(c.contact) + '</span></div>' +
    '<div class="ph-cta"><div class="ph-cta-t">¿Algo no funciona?</div><div class="ph-cta-s">Cuéntanoslo una sola vez. Nos encargamos de que llegue al equipo adecuado.</div>' +
    '<button class="btn btn-light btn-block" data-act="ph-new">' + ICON('plus') + 'Abrir un caso</button></div>' +
    '<div class="ph-h">Contacta con el CAU</div>' +
    '<div class="ph-channels">' + chans.map(k => '<button class="ph-chan" data-act="ph-new" data-channel="' + k + '"><span>' + ICON(CHANNELS[k].icon, 19) + '</span>' + CHANNELS[k].name + '</button>').join('') + '</div>' +
    '<div class="ph-h">Tus casos abiertos<button class="linkbtn" data-act="ph-tab" data-tab="cases">Ver todos</button></div>' +
    (open.length ? open.map(phCaseCard).join('') : '<div class="ph-empty">' + ICON('checkc', 22) + 'No tienes casos abiertos.</div>') +
    '</div>';
}

function phCaseCard(t) {
  const st = clientStatus(t);
  return '<button class="ph-case" data-act="ph-open" data-id="' + t.id + '">' +
    '<div class="ph-case-top"><span class="mono">' + t.id + '</span><span class="chip chip-' + st.cls + '">' + st.label + '</span></div>' +
    '<div class="ph-case-t">' + esc(t.title) + '</div>' + miniPath(t) +
    '<div class="ph-case-who">' + (t.status === 'resolved' ? 'Resuelto por ' + teamLong(t.team) : 'Lo lleva <b>' + teamLong(t.team) + '</b> · ' + ago(t.updatedAt)) + '</div></button>';
}

function phCases() {
  const all = myTickets(), open = all.filter(t => t.status === 'open'), done = all.filter(t => t.status !== 'open');
  return '<div class="ph-pad"><div class="ph-title">Mis casos</div>' +
    '<div class="ph-h">Abiertos (' + open.length + ')</div>' + (open.map(phCaseCard).join('') || '<div class="ph-empty">Nada pendiente.</div>') +
    '<div class="ph-h">Resueltos (' + done.length + ')</div>' + done.map(phCaseCard).join('') + '</div>';
}

function phHelp() {
  return '<div class="ph-pad"><div class="ph-title">Ayuda</div>' +
    '<label class="ph-search">' + ICON('search') + '<input placeholder="Busca: contraseña, VPN, impresora…" data-filter="ph-kb"></label>' +
    '<div id="ph-kb">' + KB.map(a => '<button class="ph-art" data-act="ph-article" data-id="' + a.id + '" data-text="' + esc(norm(a.title + ' ' + a.kw.join(' '))) + '"><span>' + ICON(SERVICES[a.service].icon, 17) + '</span><b>' + esc(a.title) + '</b>' + ICON('cright', 15) + '</button>').join('') + '</div></div>';
}

function phArticle() {
  const a = kbById(ui.phone.article);
  return '<div class="ph-bar"><button class="iconbtn" data-act="ph-back">' + ICON('cleft', 20) + '</button><span>Artículo de ayuda</span><span class="mono">' + a.id + '</span></div>' +
    '<div class="ph-pad"><div class="ph-title sm">' + esc(a.title) + '</div><p class="ph-p">' + esc(a.summary) + '</p>' +
    '<ol class="ph-steps">' + a.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
    '<div class="ph-ask">¿Te ha servido?<div><button class="btn btn-sm" data-act="ph-back">' + ICON('thumb') + 'Sí, gracias</button><button class="btn btn-sm btn-primary" data-act="ph-new">Sigo con el problema</button></div></div></div>';
}

/* ---------- alta de caso ---------- */
function phNew() {
  const p = ui.phone, d = p.draft;
  const bar = '<div class="ph-bar"><button class="iconbtn" data-act="' + (p.step > 1 ? 'ph-step' : 'ph-back') + '" data-step="' + (p.step - 1) + '">' + ICON('cleft', 20) + '</button><span>Nuevo caso</span><span class="ph-dots"><i class="' + (p.step >= 1 ? 'on' : '') + '"></i><i class="' + (p.step >= 2 ? 'on' : '') + '"></i><i class="' + (p.step >= 3 ? 'on' : '') + '"></i></span></div>';
  if (p.step === 1) {
    return bar + '<div class="ph-pad"><div class="ph-title sm">¿Cómo prefieres contactar?</div><p class="ph-p">Elijas el que elijas, es el mismo caso y lo verás aquí.</p>' +
      Object.keys(CHANNELS).map(k => '<button class="ph-row" data-act="ph-chan" data-channel="' + k + '"><span class="ph-row-i">' + ICON(CHANNELS[k].icon, 19) + '</span><span><b>' + CHANNELS[k].long + '</b><em>' + CHANNELS[k].desc + '</em></span>' + ICON('cright', 16) + '</button>').join('') + '</div>';
  }
  if (p.step === 2) {
    const ch = CHANNELS[d.channel];
    return bar + '<div class="ph-pad">' +
      '<button class="ph-chanpick" data-act="ph-step" data-step="1">' + ICON(ch.icon, 15) + ch.long + '<em>Cambiar</em></button>' +
      '<div class="ph-title sm">Cuéntanos qué pasa</div>' +
      '<textarea class="ph-ta' + (p.err ? ' err' : '') + '" rows="4" placeholder="Describe el problema con tus palabras…" data-model="ph.desc">' + esc(ui.model['ph.desc'] || '') + '</textarea>' +
      '<button class="linkbtn" data-act="ph-example">' + ICON('zap', 13) + 'Rellenar con un caso de ejemplo</button>' +
      '<div class="ph-label">Servicio afectado</div><div class="ph-chips">' + Object.keys(SERVICES).map(k => '<button class="' + (d.service === k ? 'on' : '') + '" data-act="ph-svc" data-svc="' + k + '">' + SERVICES[k].name + '</button>').join('') + '</div>' +
      '<button class="ph-toggle' + (d.blocking ? ' on' : '') + '" data-act="ph-block"><i></i>Me impide trabajar</button>' +
      '<div class="ph-label">Evidencias <em>fotos, capturas o ficheros</em></div>' +
      '<div class="ph-evs">' + d.evidence.map((e, i) => '<div class="ph-ev">' + evThumb(draftEv(e)) + '<button data-act="ph-evdel" data-i="' + i + '" title="Quitar">' + ICON('x', 11) + '</button></div>').join('') +
      '<button class="ph-evadd" data-act="ph-evadd" data-kind="photo">' + ICON('camera', 17) + 'Foto</button>' +
      '<button class="ph-evadd" data-act="ph-evadd" data-kind="shot">' + ICON('image', 17) + 'Captura</button>' +
      '<label class="ph-evadd">' + ICON('clip', 17) + 'Fichero<input type="file" hidden data-file="draft"></label></div>' +
      '</div><div class="ph-foot"><button class="btn btn-primary btn-block" data-act="ph-next">Continuar' + ICON('right') + '</button></div>';
  }
  const sug = kbSuggest(ui.model['ph.desc'] || '', d.service).filter(x => x.score >= KB_STRONG);
  return bar + '<div class="ph-pad"><div class="ph-title sm">Antes de enviarlo…</div><p class="ph-p">Esto ha resuelto casos parecidos al tuyo. Si no te sirve, lo enviamos al CAU tal cual.</p>' +
    sug.map(x => {
      const open = p.kbOpen === x.a.id;
      return '<div class="ph-kb' + (open ? ' open' : '') + '"><button data-act="ph-kbtoggle" data-id="' + x.a.id + '"><span>' + ICON('book', 16) + '</span><b>' + esc(x.a.title) + '</b>' + ICON(open ? 'cdown' : 'cright', 15) + '</button>' +
        (open ? '<ol class="ph-steps">' + x.a.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' : '') + '</div>';
    }).join('') + '</div><div class="ph-foot">' +
    '<button class="btn btn-primary btn-block" data-act="ph-submit">' + ICON('send') + 'Enviar al CAU por ' + chanLow(d.channel, true) + '</button>' +
    '<button class="btn btn-block" data-act="ph-solved">' + ICON('thumb') + 'Me ha servido, ya está resuelto</button></div>';
}

function phDone() {
  return '<div class="ph-center"><span class="ph-big ok">' + ICON('check', 30) + '</span><div class="ph-title sm">¡Resuelto sin esperas!</div><p class="ph-p">Nos alegra que el artículo te haya servido. Si vuelve a pasar, aquí nos tienes.</p><button class="btn btn-primary" data-act="ph-back">Volver al inicio</button></div>';
}

function phCalling() {
  const o = ui.phone.overlay;
  return '<div class="ph-ov ph-ring"><span class="avatar av-xl pulse">' + ICON('phone', 30) + '</span><div class="ph-ring-t">Llamando al CAU…</div><p>' + esc(o.text) + '</p></div>';
}

/* ---------- detalle del caso ---------- */
function phCase(t) {
  const p = ui.phone, seg = (id, label) => '<button class="' + (p.ctab === id ? 'on' : '') + '" data-act="ph-ctab" data-tab="' + id + '">' + label + '</button>';
  let body = p.ctab === 'chat' ? phChat(t) : p.ctab === 'files' ? phFiles(t) : phStatus(t);
  return '<div class="ph-bar"><button class="iconbtn" data-act="ph-back">' + ICON('cleft', 20) + '</button><span class="mono">' + t.id + '</span><span class="chip chip-muted">' + ICON(CHANNELS[t.channel].icon, 12) + CHANNELS[t.channel].name + '</span></div>' +
    '<div class="ph-pad tight"><div class="ph-title sm">' + esc(t.title) + '</div>' +
    '<div class="seg">' + seg('status', 'Estado') + seg('chat', 'Mensajes') + seg('files', 'Evidencias (' + t.evidence.length + ')') + '</div></div>' + body;
}

function phStatus(t) {
  const st = clientStatus(t), tm = TEAMS[t.team], path = pathOf(t), res = t.status === 'resolved';
  let hero;
  if (res) {
    hero = '<div class="ph-hero ok"><div class="ph-hero-k">' + ICON('checkc', 15) + 'Resuelto · ' + when(t.updatedAt) + '</div><p>' + esc(t.solution) + '</p>' +
      '<div class="ph-rate"><span>' + (t.rating ? '¡Gracias por tu valoración!' : '¿Qué tal te hemos atendido?') + '</span><div>' +
      [1, 2, 3, 4, 5].map(n => '<button class="' + (n <= t.rating ? 'on' : '') + '" data-act="ph-rate" data-n="' + n + '">' + ICON('star', 20) + '</button>').join('') + '</div></div></div>';
  } else {
    hero = '<div class="ph-hero lvl' + tm.level + '"><div class="ph-hero-k"><span class="live"></span>' + st.label + ' · actualizado ' + ago(t.updatedAt) + '</div>' +
      '<div class="ph-who"><span class="avatar">' + initials(tm.agent) + '</span><div><em>Lo lleva ahora</em><b>' + esc(tm.agent) + '</b><span>' + teamLong(t.team) + ' · ' + tm.dept + '</span></div></div></div>' +
      '<div class="ph-actions"><button data-act="ph-video" data-id="' + t.id + '">' + ICON('video', 18) + 'Videollamada</button><button data-act="ph-ctab" data-tab="chat">' + ICON('chat', 18) + 'Escribir</button><button data-act="ph-ctab" data-tab="files">' + ICON('clip', 18) + 'Adjuntar</button></div>';
  }
  let steps = '<li class="done"><b>Recibido por ' + chanLow(t.channel) + '</b><span>' + when(t.createdAt) + '</span></li>';
  path.forEach((h, i) => {
    const m = TEAMS[h.team], cur = !res && i === path.length - 1;
    steps += '<li class="' + (cur ? 'cur' : 'done') + ' lvl' + m.level + '"><b>' + teamLong(h.team) + '</b><span>' + m.dept + ' · ' + (cur ? 'desde las ' : '') + when(h.at) + '</span>' +
      (h.from ? '<p>Lo pasamos a un especialista con todo tu historial' + (t.evidence.length ? ' y tus evidencias' : '') + '. No tuviste que repetir nada.</p>' : '') + '</li>';
  });
  steps += '<li class="' + (res ? 'done ok' : 'todo') + '"><b>Resuelto</b>' + (res ? '<span>' + when(t.updatedAt) + '</span>' : '') + '</li>';
  return '<div class="ph-pad tight">' + hero + '<div class="ph-h">Recorrido de tu caso</div><ol class="ph-track">' + steps + '</ol></div>';
}

function phChat(t) {
  let h = '';
  t.events.filter(e => e.pub).forEach(e => {
    if (e.kind === 'created') h += '<div class="bub me">' + esc(e.text) + (e.evIds && e.evIds.length ? '<em>' + ICON('clip', 11) + plural(e.evIds.length, 'evidencia', 'evidencias') + '</em>' : '') + '<i>' + hhmm(e.at) + '</i></div>';
    else if (e.kind === 'msg') h += '<div class="bub ' + (e.side === 'client' ? 'me' : 'them') + '">' + (e.side === 'tech' ? '<b>' + esc(e.by) + ' · ' + TEAMS[e.team].name + '</b>' : '') + esc(e.text) + '<i>' + hhmm(e.at) + '</i></div>';
    else if (e.kind === 'assigned') h += '<div class="sys">Te atiende ' + esc(e.by) + ' (' + teamLong(e.team) + ')</div>';
    else if (e.kind === 'escalation') h += '<div class="sys strong">' + ICON('escalate', 12) + 'Tu caso ha pasado a ' + teamLong(e.to) + ' · ' + TEAMS[e.to].dept + '. Te atiende ' + esc(TEAMS[e.to].agent) + '.</div>';
    else if (e.kind === 'kb') h += '<button class="bub them card" data-act="ph-article" data-id="' + e.kbId + '"><b>' + esc(e.by) + ' te envía un artículo</b>' + esc(kbById(e.kbId).title) + '<em>' + ICON('book', 11) + 'Abrir</em></button>';
    else if (e.kind === 'evidence') h += '<div class="sys">' + ICON('clip', 12) + esc(e.by) + ' añadió una evidencia</div>';
    else if (e.kind === 'video') h += '<div class="sys">' + ICON('video', 12) + 'Videollamada de asistencia · ' + mmss(e.secs) + '</div>';
    else if (e.kind === 'resolved') h += '<div class="sys strong ok">' + ICON('checkc', 12) + 'Caso resuelto por ' + teamLong(e.team) + '</div>';
  });
  return '<div class="ph-chat" data-scroll="ph-chat" data-bottom="1">' + h + '</div>' +
    (t.status === 'open' ? '<div class="ph-composer"><input placeholder="Escribe un mensaje…" data-model="ph.msg" data-enter="ph-send" value="' + esc(ui.model['ph.msg'] || '') + '"><button class="iconbtn solid" data-act="ph-send">' + ICON('send', 16) + '</button></div>' : '');
}

function phFiles(t) {
  return '<div class="ph-pad tight"><p class="ph-p">Todo lo que adjuntas viaja con el caso: lo ve cualquier técnico que lo atienda.</p><div class="ph-files">' +
    t.evidence.map(e => '<button class="ph-file" data-act="ev-open" data-id="' + t.id + '" data-ev="' + e.id + '">' + evThumb(e) + '<b>' + esc(e.name) + '</b><span>' + (e.side === 'cliente' ? 'Tú' : esc(e.by)) + ' · ' + when(e.at) + '</span></button>').join('') + '</div>' +
    (t.status === 'open' ? '<div class="ph-evs"><button class="ph-evadd" data-act="ph-attach" data-kind="photo">' + ICON('camera', 17) + 'Foto</button><button class="ph-evadd" data-act="ph-attach" data-kind="shot">' + ICON('image', 17) + 'Captura</button><label class="ph-evadd">' + ICON('clip', 17) + 'Fichero<input type="file" hidden data-file="case"></label></div>' : '') + '</div>';
}

/* ---------- videollamada ---------- */
// La imagen y el puntero comparten una caja 4:5 para que lo señalado coincida en móvil y consola.
function camView(ptr) {
  const real = typeof CAM !== 'undefined' && CAM;
  return '<div class="camwrap"><div class="camshake' + (real ? ' real' : '') + '">' + (real ? '<video class="art" data-cam autoplay muted playsinline></video>' : ART.scene) +
    (ptr ? '<span class="ptr" style="left:' + ptr.x + '%;top:' + ptr.y + '%"></span>' : '') + '</div></div>';
}
function phVideo(v, t) {
  const tm = TEAMS[v.team];
  if (v.status === 'ringing') {
    if (v.from === 'tech') return '<div class="ph-ov ph-ring"><span class="avatar av-xl pulse">' + initials(tm.agent) + '</span><div class="ph-ring-t">' + esc(tm.agent) + '</div><p>' + teamLong(v.team) + ' quiere iniciar una videollamada para ayudarte con ' + t.id + '.</p>' +
      '<div class="ph-ring-b"><button class="round red" data-act="v-end">' + ICON('x', 22) + '</button><button class="round green" data-act="v-accept">' + ICON('video', 22) + '</button></div></div>';
    return '<div class="ph-ov ph-ring"><span class="avatar av-xl pulse">' + ICON('video', 28) + '</span><div class="ph-ring-t">Llamando al equipo…</div><p>' + teamLong(v.team) + ' recibirá tu videollamada con el caso ' + t.id + ' delante.</p><div class="ph-ring-b"><button class="round red" data-act="v-end">' + ICON('x', 22) + '</button></div></div>';
  }
  return '<div class="ph-ov ph-call"><div class="call-main">' + camView(v.pointer) +
    '<div class="call-top"><span class="rec"></span>Asistencia remota · <span class="mono" data-timer="' + v.startedAt + '">00:00</span></div>' +
    '<div class="call-pip">' + ART.tech + '<span>' + esc(tm.agent) + '</span></div></div>' +
    '<div class="call-hint">' + ICON(v.pointer ? 'target' : 'video', 14) + (v.pointer ? esc(tm.agent.split(' ')[0]) + ' te está señalando dónde mirar.' : 'Estás enseñando tu cámara a ' + esc(tm.agent.split(' ')[0]) + '.') + '</div>' +
    '<div class="call-bar"><button class="round" data-act="cam-toggle" title="Usar la cámara real de este equipo">' + ICON('camera', 20) + '</button><button class="round">' + ICON('mic', 20) + '</button><button class="round red" data-act="v-end">' + ICON('phone', 20) + '</button></div></div>';
}

/* ---------- acciones ---------- */
function phGoCase(id) { Object.assign(ui.phone, { screen: 'case', ticketId: id, ctab: 'status', draft: null, overlay: null }); if (db.push && db.push.ticketId === id) ui.pushSeen = db.push.at; }
function phSubmit() {
  const d = ui.phone.draft, desc = (ui.model['ph.desc'] || '').trim();
  const seed = d.seed ? FLOW_SEEDS[d.seed] : null;
  const tag = d.seed && !flowTicket(d.seed) ? d.seed : (db.flow && !flowTicket(db.flow) ? db.flow : null);
  const t = createTicket({ channel: d.channel || 'app', service: d.service || 'otro', desc, title: seed && desc === seed.desc ? seed.title : '',
    blocking: d.blocking, evidence: d.evidence, scenario: tag, script: tag ? FLOW_SEEDS[tag].script : null });
  ui.model['ph.desc'] = '';
  phGoCase(t.id);
  focusConsole('cau', t.id);
  if (t.channel === 'telefono') {
    ui.phone.overlay = { text: 'Laura Gil atiende tu llamada. El caso ' + t.id + ' se ha abierto automáticamente con lo que nos has contado.' };
    setTimeout(() => { ui.phone.overlay = null; render(); }, 2600);
  } else if (t.channel === 'video') videoStart(t, 'client');
  commit();
}
Object.assign(ACTIONS, {
  'ph-tab': d => { Object.assign(ui.phone, { tab: d.tab, screen: d.tab, draft: null }); render(); },
  'ph-back': () => {
    const p = ui.phone;
    if (p.screen === 'article' && p.prev === 'case' && T(p.ticketId)) p.screen = 'case'; else p.screen = p.tab;
    p.prev = null; p.draft = null; render();
  },
  'ph-new': d => { Object.assign(ui.phone, { screen: 'new', step: d.channel ? 2 : 1, err: false, kbOpen: null, draft: { channel: d.channel || null, service: null, blocking: false, evidence: [], seed: null } }); ui.model['ph.desc'] = ''; render(); },
  'ph-chan': d => { ui.phone.draft.channel = d.channel; ui.phone.step = 2; render(); },
  'ph-step': d => { ui.phone.step = Math.max(1, Number(d.step)); render(); },
  'ph-svc': d => { ui.phone.draft.service = d.svc; render(); },
  'ph-block': () => { ui.phone.draft.blocking = !ui.phone.draft.blocking; render(); },
  'ph-evadd': d => { ui.phone.draft.evidence.push(d.kind); render(); },
  'ph-evdel': d => { ui.phone.draft.evidence.splice(Number(d.i), 1); render(); },
  'ph-example': () => {
    const order = ['A', 'B', 'C', 'D'];
    const k = db.flow && !flowTicket(db.flow) ? db.flow : (order.find(f => !flowTicket(f)) || 'D'), s = FLOW_SEEDS[k];
    // Con el guion activo manda el canal del flujo; si no, se respeta el que eligió el usuario.
    const channel = db.flow === k || !ui.phone.draft.channel ? s.channel : ui.phone.draft.channel;
    Object.assign(ui.phone.draft, { channel, service: s.service, blocking: s.blocking, evidence: s.evidence.slice(), seed: k });
    ui.model['ph.desc'] = s.desc; ui.phone.err = false; render();
  },
  'ph-next': () => {
    const desc = (ui.model['ph.desc'] || '').trim();
    if (!desc) { ui.phone.err = true; render(); return; }
    ui.phone.err = false;
    if (kbSuggest(desc, ui.phone.draft.service).some(x => x.score >= KB_STRONG)) { ui.phone.step = 3; render(); } else phSubmit();
  },
  'ph-kbtoggle': d => { ui.phone.kbOpen = ui.phone.kbOpen === d.id ? null : d.id; render(); },
  'ph-solved': () => { ui.phone.screen = 'done'; ui.phone.draft = null; ui.model['ph.desc'] = ''; render(); },
  'ph-submit': () => phSubmit(),
  'ph-open': d => { phGoCase(d.id); render(); },
  'ph-ctab': d => { ui.phone.ctab = d.tab; render(); },
  'ph-article': d => { ui.phone.prev = ui.phone.screen; ui.phone.article = d.id; ui.phone.screen = 'article'; render(); },
  'ph-send': () => {
    const t = T(ui.phone.ticketId), text = (ui.model['ph.msg'] || '').trim();
    if (!t || !text) return;
    addMessage(t, 'client', text); ui.model['ph.msg'] = ''; commit();
  },
  'ph-attach': d => { const t = T(ui.phone.ticketId); addEvidence(t, d.kind, t.contact, 'cliente'); commit(); },
  'ph-rate': d => { const t = T(ui.phone.ticketId); t.rating = Number(d.n); sync('PATCH', t, 'Valoración del cliente: ' + t.rating + '/5'); commit(); },
  'ph-video': d => { videoStart(T(d.id), 'client'); commit(); },
});
