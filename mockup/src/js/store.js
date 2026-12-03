// Estado del mockup: `db` se comparte y persiste (tickets); `ui` es local a cada ventana.
const LS_KEY = 'integra-cau-mockup-v1';
const BLOBS = {}; // imágenes reales subidas o capturadas (solo en memoria)

let db = null;
const ui = {
  view: 'split',           // split | client | console
  role: 'cau',             // equipo con el que se trabaja en la consola
  ctab: 'queue',           // queue | all | kb | rules | integ
  selected: null,
  filter: 'all',
  compose: 'public',
  kbSel: null,
  phone: { tab: 'home', screen: 'home', ticketId: null, ctab: 'status', step: 1, draft: null, kbOpen: null, article: null, overlay: null },
  modal: null,
  guide: true,
  model: {},
  toast: null,
  pushSeen: 0,
  sim: { client: 'cierzo', service: 'cloud', type: 'averia', level: 1 },
};

/* ---------- utilidades ---------- */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function pad(n) { return String(n).padStart(2, '0'); }
function hhmm(ts) { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function when(ts) {
  const d = new Date(ts), n = new Date();
  if (d.toDateString() === n.toDateString()) return hhmm(ts);
  if (d.toDateString() === new Date(n - 864e5).toDateString()) return 'ayer ' + hhmm(ts);
  return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + hhmm(ts);
}
function ago(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return 'ahora mismo';
  if (m < 60) return 'hace ' + m + ' min';
  const h = Math.round(m / 60);
  return h < 24 ? 'hace ' + h + ' h' : 'hace ' + Math.round(h / 24) + ' d';
}
function mmss(secs) { return pad(Math.floor(secs / 60)) + ':' + pad(secs % 60); }
function teamShort(id) { return TEAMS[id].name + ' · N' + TEAMS[id].level; }
function teamLong(id) { return TEAMS[id].name + ' · Nivel ' + TEAMS[id].level; }
function chanLow(k, short) { return (short ? CHANNELS[k].name : CHANNELS[k].long).toLowerCase().replace('cau', 'CAU').replace('whatsapp', 'WhatsApp'); }
function initials(name) { return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

/* ---------- persistencia ---------- */
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch (e) { /* sin almacenamiento: seguimos en memoria */ } }
function load() {
  try { const raw = localStorage.getItem(LS_KEY); const o = raw && JSON.parse(raw); if (o && o.v === 1 && Array.isArray(o.tickets)) return o; } catch (e) { /* estado ilegible: se regenera */ }
  return null;
}

/* ---------- datos iniciales ---------- */
function seedDb() {
  const now = Date.now(), M = 60000;
  const d = { v: 1, seq: 2040, evSeq: 0, tickets: [], syncLog: [], rulesOff: {}, video: null, push: null, flow: null };
  function bg(num, minsAgo, o) {
    const at = now - minsAgo * M, id = 'INC-' + num, c = CLIENTS[o.client];
    const t = { id, ext: 'TK-' + (86000 + num), title: o.title, desc: o.desc, client: o.client, contact: c.contact, service: o.service, type: o.type,
      priority: o.priority || 'P3', channel: o.channel, status: 'open', team: 'cau', createdAt: at, updatedAt: at,
      events: [], evidence: [], kb: {}, scenario: null, script: null, rating: 0, solution: '' };
    t.events.push({ id: id + '-1', at, kind: 'created', pub: true, by: c.contact, text: o.desc, evIds: [] });
    t.events.push({ id: id + '-2', at: at + M, kind: 'assigned', pub: true, by: TEAMS.cau.agent, team: 'cau' });
    if (o.hop) {
      const hat = at + 9 * M;
      t.events.push({ id: id + '-3', at: hat, kind: 'escalation', pub: true, by: TEAMS.cau.agent, from: 'cau', to: o.hop.to, reason: o.hop.reason, rule: o.hop.rule, proposed: o.hop.to, override: false, kbTried: [] });
      t.team = o.hop.to; t.updatedAt = hat;
    }
    if (o.solution) {
      const sat = at + 30 * M;
      t.events.push({ id: id + '-4', at: sat, kind: 'resolved', pub: true, by: TEAMS[t.team].agent, team: t.team, text: o.solution });
      t.status = 'resolved'; t.solution = o.solution; t.updatedAt = sat; t.rating = o.rating || 0;
    }
    d.tickets.push(t);
  }
  bg(2038, 70, { client: 'aldaba', service: 'puesto', type: 'seguridad', channel: 'telefono', priority: 'P1', title: 'Alerta del antivirus en el equipo de dirección',
    desc: 'El antivirus ha bloqueado un fichero adjunto y el equipo se ha quedado aislado de la red.',
    hop: { to: 'seg', rule: 'R1', reason: 'Alerta de malware con aislamiento automático del equipo. Se trata como incidente de seguridad.' } });
  bg(2036, 120, { client: 'sotos', service: 'red', type: 'averia', channel: 'whatsapp', priority: 'P2', title: 'La Wi-Fi de la sala de catas se corta',
    desc: 'Los clientes de la sala de catas pierden la conexión cada pocos minutos.',
    hop: { to: 'redes', rule: 'R4', reason: 'Reinicio del punto de acceso sin mejora. Requiere revisión de la configuración de radio.' } });
  bg(2033, 40, { client: 'sotos', service: 'puesto', type: 'averia', channel: 'telefono', priority: 'P4', title: 'La impresora del almacén no imprime',
    desc: 'La impresora de etiquetas aparece sin conexión desde ayer.' });
  bg(2031, 95, { client: 'aldaba', service: 'red', type: 'acceso', channel: 'email', title: 'La VPN no conecta desde casa',
    desc: 'Una doctora no consigue conectar la VPN desde su domicilio; en la clínica funciona.' });
  bg(2025, 180, { client: 'aldaba', service: 'backup', type: 'peticion', channel: 'app', title: 'Restaurar una carpeta borrada por error',
    desc: 'Se ha borrado la carpeta de plantillas de informes y la necesitamos como estaba el lunes.',
    hop: { to: 'sgn2', rule: 'R2', reason: 'La carpeta supera el límite de restauración del CAU. Pasa al técnico referente del cliente.' } });
  bg(2019, 26 * 60, { client: 'cierzo', service: 'm365', type: 'peticion', channel: 'app', title: 'Alta de un usuario nuevo en Microsoft 365',
    desc: 'Necesitamos una cuenta con correo para una incorporación en almacén.',
    solution: 'Usuario creado con licencia y buzón. Credenciales entregadas a la responsable.', rating: 5 });
  d.syncLog.push({ at: now - 70 * M, method: 'PATCH', ext: 'TK-88038', id: 'INC-2038', detail: 'Grupo asignado → Seguridad · N3 (Ciberseguridad)' });
  d.syncLog.push({ at: now - 95 * M, method: 'POST', ext: 'TK-88031', id: 'INC-2031', detail: 'Ticket creado · canal Email · 0 adjuntos' });
  return d;
}

/* ---------- consultas ---------- */
function T(id) { return db.tickets.find(t => t.id === id); }
function queueOf(team) { return db.tickets.filter(t => t.team === team && t.status === 'open'); }
function myTickets() { return db.tickets.filter(t => t.client === ME).sort((a, b) => (a.status === b.status ? b.updatedAt - a.updatedAt : a.status === 'open' ? -1 : 1)); }
function flowTicket(f) { return db.tickets.find(t => t.scenario === f); }
function pathOf(t) {
  const p = [{ team: 'cau', at: t.createdAt }];
  t.events.forEach(e => { if (e.kind === 'escalation') p.push({ team: e.to, at: e.at, from: e.from, by: e.by, reason: e.reason, rule: e.rule, override: e.override, proposed: e.proposed }); });
  return p;
}
function statsOf(t) {
  return {
    events: t.events.length,
    evidence: t.evidence.length,
    notes: t.events.filter(e => e.kind === 'note').length,
    hops: t.events.filter(e => e.kind === 'escalation').length,
    kb: Object.keys(t.kb).length,
  };
}
function inferType(text) {
  const n = norm(text);
  if (/(lent|tarda|rendimiento)/.test(n)) return 'rendimiento';
  if (/(contrasena|acceder|entrar|acceso|iniciar sesion|bloquead)/.test(n)) return 'acceso';
  if (/(alta de|solicit|necesitamos un|necesito un)/.test(n)) return 'peticion';
  return 'averia';
}

/* ---------- motor de reglas ---------- */
function matchRule(ctx) {
  for (const r of RULES) {
    if (db.rulesOff[r.id]) continue;
    if (!r.from.includes(ctx.level)) continue;
    if (r.to === ctx.team) continue;
    const w = r.when;
    if (w.type && !w.type.includes(ctx.type)) continue;
    if (w.client && !w.client.includes(ctx.client)) continue;
    if (w.service && !w.service.includes(ctx.service)) continue;
    return r;
  }
  return null;
}
function propose(t, typeOverride) {
  return matchRule({ client: t.client, service: t.service, type: typeOverride || t.type, level: TEAMS[t.team].level, team: t.team });
}

/* ---------- base de conocimiento ---------- */
function kbSuggest(text, service) {
  const n = norm(text);
  return KB.map(a => {
    let hits = 0;
    a.kw.forEach(k => { if (n.includes(k)) hits++; });
    const svc = a.service === service ? 1 : 0;
    return { a, hits, score: hits ? Math.min(94, 44 + hits * 12 + svc * 10) : (svc ? 36 : 0) };
  }).filter(x => x.score > 0).sort((x, y) => y.score - x.score).slice(0, 3);
}
const KB_STRONG = 60; // por debajo, la coincidencia es demasiado floja para proponerla al cliente
function kbFor(t) { return kbSuggest(t.title + ' ' + t.desc, t.service); }
// Animaciones de entrada: solo la primera vez que aparece cada elemento, no en cada render.
const ANIM = {};
function once(key) { if (ANIM[key]) return ''; ANIM[key] = true; return ' anim'; }
function kbById(id) { return KB.find(a => a.id === id); }

/* ---------- mutaciones ---------- */
function ev(t, e) {
  const o = Object.assign({ id: t.id + '-' + (t.events.length + 1), at: Date.now(), pub: false }, e);
  t.events.push(o); t.updatedAt = o.at;
  return o;
}
function sync(method, t, detail) {
  db.syncLog.unshift({ at: Date.now(), method, ext: t.ext, id: t.id, detail });
  if (db.syncLog.length > 80) db.syncLog.pop();
}
// El aviso se identifica por su hora, no por un contador: así sigue valiendo si otra ventana reinicia los datos.
function push(t, text) { if (t.client === ME) db.push = { at: Math.max(Date.now(), db.push ? db.push.at + 1 : 0), ticketId: t.id, text }; }
function mkEvidence(e, by, side) {
  const base = typeof e === 'string' ? EV_SAMPLES[e] : e;
  db.evSeq += 1;
  const o = { id: 'ev' + db.evSeq, kind: base.kind, name: base.name, size: base.size, by, side, at: Date.now() };
  if (base.src) BLOBS[o.id] = base.src;
  return o;
}
function createTicket(o) {
  db.seq += 1;
  const now = Date.now(), client = o.client || ME, c = CLIENTS[client];
  const desc = (o.desc || '').trim();
  let title = o.title || desc.split(/[.\n]/)[0];
  if (title.length > 72) title = title.slice(0, 70).trim() + '…';
  const t = { id: 'INC-' + db.seq, ext: 'TK-' + (86000 + db.seq), title: title || 'Consulta al CAU', desc, client, contact: c.contact,
    service: o.service || 'otro', type: o.type || inferType(title + ' ' + desc), priority: o.blocking ? 'P2' : 'P3', channel: o.channel || 'app',
    status: 'open', team: 'cau', createdAt: now, updatedAt: now, events: [], evidence: [], kb: {}, scenario: o.scenario || null, script: o.script || null, rating: 0, solution: '' };
  (o.evidence || []).forEach(e => t.evidence.push(mkEvidence(e, c.contact, 'cliente')));
  ev(t, { kind: 'created', pub: true, by: c.contact, text: desc, evIds: t.evidence.map(e => e.id) });
  ev(t, { kind: 'assigned', pub: true, by: TEAMS.cau.agent, team: 'cau' });
  db.tickets.unshift(t);
  sync('POST', t, 'Ticket creado · canal ' + CHANNELS[t.channel].name + ' · ' + plural(t.evidence.length, 'adjunto', 'adjuntos'));
  return t;
}
function addMessage(t, side, text, team) {
  const by = side === 'client' ? t.contact : TEAMS[team].agent;
  ev(t, { kind: 'msg', pub: true, side, by, team: team || null, text });
  sync('PATCH', t, 'Comentario público de ' + by);
  if (side === 'tech') push(t, by + ': ' + text);
}
function addNote(t, team, text) {
  ev(t, { kind: 'note', by: TEAMS[team].agent, team, text });
  sync('PATCH', t, 'Nota interna de ' + TEAMS[team].agent);
}
function addEvidence(t, e, by, side, team) {
  const o = mkEvidence(e, by, side);
  t.evidence.push(o);
  ev(t, { kind: 'evidence', pub: true, by, side, team: team || null, evIds: [o.id] });
  sync('PATCH', t, 'Adjunto añadido: ' + o.name);
  return o;
}
function markKb(t, kbId, result, team) {
  t.kb[kbId] = result;
  ev(t, { kind: 'kb', pub: result === 'sent', by: TEAMS[team].agent, team, kbId, result });
  if (result === 'sent') push(t, 'Te hemos enviado un artículo de ayuda para tu caso ' + t.id + '.');
}
function reclassify(t, type, team) {
  if (t.type === type) return;
  ev(t, { kind: 'reclass', by: TEAMS[team].agent, team, from: t.type, to: type });
  t.type = type;
  sync('PATCH', t, 'Tipo de incidencia → ' + TYPES[type]);
}
function escalate(t, o) {
  const from = t.team, rule = propose(t);
  const tried = Object.keys(t.kb).filter(k => t.kb[k] !== 'applied');
  ev(t, { kind: 'escalation', pub: true, by: TEAMS[from].agent, from, to: o.to, reason: o.reason,
    rule: rule ? rule.id : null, proposed: rule ? rule.to : null, override: !!(rule && rule.to !== o.to), kbTried: tried });
  t.team = o.to;
  sync('PATCH', t, 'Grupo asignado → ' + teamShort(o.to) + ' (' + TEAMS[o.to].dept + ') · historial y ' + plural(t.evidence.length, 'adjunto conservado', 'adjuntos conservados'));
  push(t, 'Tu caso ' + t.id + ' ha pasado al equipo de ' + teamLong(o.to) + '. No tienes que repetir nada.');
}
function resolveTicket(t, o) {
  t.status = 'resolved'; t.solution = o.solution;
  if (o.kbId) t.kb[o.kbId] = 'applied';
  ev(t, { kind: 'resolved', pub: true, by: TEAMS[t.team].agent, team: t.team, text: o.solution, kbId: o.kbId || null });
  sync('PATCH', t, 'Estado → Resuelto por ' + teamShort(t.team));
  push(t, 'Tu caso ' + t.id + ' está resuelto. Cuéntanos qué tal ha ido.');
}
function videoStart(t, from) { db.video = { ticketId: t.id, status: 'ringing', from, team: t.team, at: Date.now(), startedAt: 0, shots: 0, pointer: null }; }
function videoAccept() { if (db.video) { db.video.status = 'active'; db.video.startedAt = Date.now(); } }
function videoShot(src) {
  const v = db.video; if (!v) return;
  const t = T(v.ticketId);
  v.shots += 1;
  addEvidence(t, { kind: 'frame', name: 'captura-videollamada-' + hhmm(Date.now()).replace(':', '') + '-' + v.shots + '.png', size: '320 KB', src }, TEAMS[v.team].agent, 'tecnico', v.team);
}
function videoEnd(forcedSecs) {
  const v = db.video; if (!v) return;
  if (v.status === 'active') {
    const t = T(v.ticketId), secs = forcedSecs || Math.max(1, Math.round((Date.now() - v.startedAt) / 1000));
    ev(t, { kind: 'video', pub: true, by: TEAMS[v.team].agent, team: v.team, secs, shots: v.shots });
    sync('PATCH', t, 'Videollamada de asistencia registrada (' + mmss(secs) + ')');
  }
  db.video = null;
}
