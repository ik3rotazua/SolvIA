// Diálogos de la consola: escalar, resolver, artículo de KB y visor de evidencias.

function renderModal() {
  const m = ui.modal;
  if (!m) { ANIM.modal = null; return ''; }
  const key = [m.type, m.id, m.kb, m.ev].join(':'), fresh = ANIM.modal !== key;
  ANIM.modal = key;
  const inner = m.type === 'esc' ? mEsc(m) : m.type === 'res' ? mRes(m) : m.type === 'kb' ? mKb(m) : mEv(m);
  return '<div class="scrim" data-act="modal-x" data-self="1"><div class="modal modal-' + m.type + (fresh ? ' anim' : '') + '">' + inner + '</div></div>';
}
function mHead(title, sub) {
  return '<div class="modal-h"><div><b>' + title + '</b><span>' + sub + '</span></div><button class="iconbtn" data-act="modal-x">' + ICON('x', 18) + '</button></div>';
}

function mEsc(m) {
  const t = T(m.id), sug = kbFor(t), sc = t.script && t.script[t.team];
  const head = mHead('Escalar ' + t.id, esc(t.title)) +
    '<div class="steps"><span class="' + (m.step === 1 ? 'on' : 'done') + '"><i>1</i>Antes de escalar</span><span class="' + (m.step === 2 ? 'on' : '') + '"><i>2</i>Destino y motivo</span></div>';
  if (m.step === 1) {
    const label = { tried: 'Probado · no resolvió', sent: 'Enviado al cliente', applied: 'Aplicado' };
    return head + '<div class="modal-b"><p class="lead">' + ICON('book', 15) + 'Estos artículos han resuelto casos parecidos. ¿Alguno lo soluciona sin escalar?</p>' +
      sug.map(x => '<div class="kbcheck"><div class="kbcheck-t"><b>' + esc(x.a.title) + '</b><span class="match">' + x.score + '%</span></div>' +
        '<span class="muted sm">' + x.a.id + ' · resolvió ' + x.a.solved + ' casos' + (t.kb[x.a.id] ? ' · <i class="st-' + t.kb[x.a.id] + '">' + label[t.kb[x.a.id]] + '</i>' : '') + '</span><p>' + esc(x.a.summary) + '</p>' +
        '<div class="kbcheck-b"><button class="btn btn-sm" data-act="kb-open" data-kb="' + x.a.id + '" data-id="' + t.id + '">Abrir pasos</button><button class="btn btn-sm" data-act="kb-mark" data-kb="' + x.a.id + '" data-id="' + t.id + '" data-result="tried">Probado, no resuelve</button><button class="btn btn-sm btn-ok" data-act="res-open" data-id="' + t.id + '" data-kb="' + x.a.id + '">Resolver con este</button></div></div>').join('') +
      '</div><div class="modal-f"><button class="btn" data-act="modal-x">Cancelar</button><button class="btn btn-primary" data-act="esc-step" data-step="2">Ninguno lo resuelve · Continuar' + ICON('right') + '</button></div>';
  }
  const type = m.etype || t.type, r = propose(t, type), to = m.to || (r ? r.to : ''), over = !!(r && to && to !== r.to), s = statsOf(t);
  const reason = ui.model['esc.reason'] || '', ready = to && reason.trim().length >= 5;
  const tried = Object.keys(t.kb).filter(k => t.kb[k] !== 'applied');
  return head + '<div class="modal-b">' +
    '<div class="field"><label>Tipo de incidencia<em>cámbialo si has descubierto qué es en realidad</em></label>' + selectHtml('data-change="esc-type"', TYPES, type) +
    (type !== t.type ? '<p class="warnline info">' + ICON('flag', 13) + 'Se reclasificará: ' + TYPES[t.type] + ' → ' + TYPES[type] + '</p>' : '') + '</div>' +
    '<div class="propbox"><div class="propbox-h">' + ICON('rules', 13) + 'Propuesta de las reglas</div>' +
    (r ? '<div class="prop"><span class="rule-id">' + r.id + '</span><div><b>' + teamLong(r.to) + '</b><em>' + TEAMS[r.to].dept + '</em><p>' + r.dim + ' = ' + r.cond + '. ' + r.why + '</p></div></div>'
       : '<p class="muted sm">Ninguna regla aplica desde este nivel: elige tú el destino.</p>') + '</div>' +
    '<div class="field"><label>Destino<em>puedes corregir la propuesta</em></label><div class="dest">' +
    TEAM_ORDER.filter(id => id !== t.team).map(id => '<button class="dest-b lvl' + TEAMS[id].level + (to === id ? ' on' : '') + '" data-act="esc-to" data-team="' + id + '"><b>' + teamShort(id) + '</b><em>' + TEAMS[id].dept + '</em>' + (r && r.to === id ? '<i>Propuesto</i>' : '') + '</button>').join('') + '</div>' +
    (over ? '<p class="warnline">' + ICON('alert', 13) + 'Has corregido el destino que proponía la regla ' + r.id + '. Quedará registrado en el historial.</p>' : '') + '</div>' +
    '<div class="field"><label>Motivo del escalado<em>obligatorio</em>' + (sc && sc.reason ? '<button class="linkbtn" data-act="esc-suggest">' + ICON('zap', 12) + 'Usar texto de ejemplo</button>' : '') + '</label>' +
    '<textarea rows="3" data-model="esc.reason" data-req="esc-go" placeholder="Qué has comprobado y por qué lo pasas a este equipo…">' + esc(reason) + '</textarea></div>' +
    '<div class="carry">' + ICON('layers', 15) + '<span><b>Viaja con el ticket:</b> ' + plural(s.events, 'evento', 'eventos') + ' de historial · ' + plural(s.evidence, 'evidencia', 'evidencias') + ' · ' + plural(s.notes, 'nota interna', 'notas internas') + (tried.length ? ' · KB probada: ' + tried.join(', ') : '') + '.' +
    (to ? ' El cliente verá que su caso pasa a ' + teamLong(to) + ' sin tener que repetir nada.' : '') + '</span></div></div>' +
    '<div class="modal-f">' + (sug.length ? '<button class="btn" data-act="esc-step" data-step="1">' + ICON('cleft') + 'Atrás</button>' : '<button class="btn" data-act="modal-x">Cancelar</button>') +
    '<button class="btn btn-primary" id="esc-go" data-act="esc-go" data-block="' + (to ? '0' : '1') + '"' + (ready ? '' : ' disabled') + '>' + ICON('escalate') + (to ? 'Escalar a ' + teamShort(to) : 'Elige un destino') + '</button></div>';
}

function mRes(m) {
  const t = T(m.id), sc = t.script && t.script[t.team], text = ui.model['res.text'] || '';
  const opts = { '': 'Ninguno' };
  kbFor(t).forEach(x => { opts[x.a.id] = x.a.id + ' · ' + x.a.title; });
  if (m.kb && !opts[m.kb]) opts[m.kb] = m.kb + ' · ' + kbById(m.kb).title;
  return mHead('Resolver ' + t.id, esc(t.title)) + '<div class="modal-b">' +
    '<div class="field"><label>Solución aplicada<em>el cliente la verá en su app</em>' + (sc && sc.solution ? '<button class="linkbtn" data-act="res-suggest">' + ICON('zap', 12) + 'Usar texto de ejemplo</button>' : '') + '</label>' +
    '<textarea rows="4" data-model="res.text" data-req="res-go" placeholder="Qué se ha hecho para resolverlo…">' + esc(text) + '</textarea></div>' +
    '<div class="field"><label>Artículo de la base de conocimiento utilizado</label>' + selectHtml('data-change="res-kb"', opts, m.kb || '') + '</div>' +
    '<div class="carry">' + ICON('link', 15) + '<span>Al resolver se avisa a ' + esc(t.contact) + ' por ' + chanLow(t.channel) + ' y se cierra el ticket <b class="mono">' + t.ext + '</b> en la herramienta de ticketing.</span></div></div>' +
    '<div class="modal-f"><button class="btn" data-act="modal-x">Cancelar</button><button class="btn btn-ok" id="res-go" data-act="res-go" data-block="0"' + (text.trim().length >= 5 ? '' : ' disabled') + '>' + ICON('check') + 'Marcar como resuelto</button></div>';
}

function mKb(m) {
  const a = kbById(m.kb), t = m.id ? T(m.id) : null, can = t && t.status === 'open' && t.team === ui.role;
  return mHead(a.id, esc(a.title)) + '<div class="modal-b"><p class="lead">' + esc(a.summary) + '</p><ol class="steplist">' + a.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol></div>' +
    (can ? '<div class="modal-f"><button class="btn" data-act="kb-mark" data-kb="' + a.id + '" data-id="' + t.id + '" data-result="sent">' + ICON('send') + 'Enviar al cliente</button><button class="btn" data-act="kb-mark" data-kb="' + a.id + '" data-id="' + t.id + '" data-result="tried">Probado, no resuelve</button><button class="btn btn-ok" data-act="res-open" data-id="' + t.id + '" data-kb="' + a.id + '">' + ICON('check') + 'Resolver con este artículo</button></div>' : '');
}

function mEv(m) {
  const t = T(m.id), e = t.evidence.find(x => x.id === m.ev);
  const view = e.kind === 'log'
    ? '<pre class="logview">' + LOG_SAMPLE.map(l => '<span class="' + (/203\.0\.113\.47|Permitir-RDP|CustomScript/.test(l) ? 'hot' : '') + '">' + esc(l) + '</span>').join('\n') + '</pre>'
    : '<div class="evbig">' + evThumb(e) + '</div>';
  return mHead(esc(e.name), e.size + ' · adjuntada por ' + esc(e.by) + (e.side === 'cliente' ? ' (cliente)' : ' (técnico)') + ' · ' + when(e.at)) +
    '<div class="modal-b">' + view + '<p class="muted sm">Forma parte del ticket ' + t.id + ': la ven todos los equipos por los que pasa el caso.</p></div>';
}

/* ---------- acciones ---------- */
function closeModal() { ui.modal = ui.modal && ui.modal.back ? ui.modal.back : null; }
Object.assign(ACTIONS, {
  'modal-x': () => { closeModal(); render(); },
  'esc-open': d => { const t = T(d.id); ui.model['esc.reason'] = ''; ui.modal = { type: 'esc', id: t.id, step: kbFor(t).length ? 1 : 2, etype: null, to: null }; render(); },
  'esc-step': d => {
    const m = ui.modal, t = T(m.id);
    if (Number(d.step) === 2) kbFor(t).filter(x => x.score >= KB_STRONG && !t.kb[x.a.id]).forEach(x => markKb(t, x.a.id, 'tried', t.team));
    m.step = Number(d.step); commit();
  },
  'esc-to': d => { ui.modal.to = d.team; render(); },
  'esc-suggest': () => {
    const m = ui.modal, t = T(m.id), sc = t.script[t.team];
    ui.model['esc.reason'] = sc.reason;
    if (sc.reclass) { m.etype = sc.reclass; m.to = null; }
    render();
  },
  'esc-go': () => {
    const m = ui.modal, t = T(m.id), type = m.etype || t.type, from = t.team;
    const reason = (ui.model['esc.reason'] || '').trim();
    const r = propose(t, type), to = m.to || (r ? r.to : null);
    if (!to || reason.length < 5) return;
    reclassify(t, type, from);
    escalate(t, { to, reason });
    ui.modal = null; ui.model['esc.reason'] = '';
    toast(t.id + ' escalado a ' + teamShort(to) + ' con todo su historial' + (t.evidence.length ? ' y ' + plural(t.evidence.length, 'evidencia', 'evidencias') : '') + '.', to, t.id);
    commit();
  },
  'res-open': d => {
    const t = T(d.id), sc = t.script && t.script[t.team];
    ui.model['res.text'] = d.kb ? (sc && sc.solution ? sc.solution : 'Resuelto aplicando el artículo ' + d.kb + ': ' + kbById(d.kb).title + '.') : '';
    ui.modal = { type: 'res', id: t.id, kb: d.kb || (sc && sc.kb && sc.solution ? sc.kb : '') }; render();
  },
  'res-suggest': () => { const t = T(ui.modal.id); ui.model['res.text'] = t.script[t.team].solution; render(); },
  'res-go': () => {
    const m = ui.modal, t = T(m.id), text = (ui.model['res.text'] || '').trim();
    if (text.length < 5) return;
    resolveTicket(t, { solution: text, kbId: m.kb || null });
    ui.modal = null; ui.model['res.text'] = '';
    toast(t.id + ' resuelto. ' + t.contact.split(' ')[0] + ' ya lo ve en su app.');
    commit();
  },
  'kb-open': d => { ui.modal = { type: 'kb', kb: d.kb, id: d.id || null, back: ui.modal && ui.modal.type === 'esc' ? ui.modal : null }; render(); },
  'kb-mark': d => {
    const t = T(d.id);
    markKb(t, d.kb, d.result, t.team);
    if (ui.modal && ui.modal.type === 'kb') closeModal();
    if (d.result === 'sent') toast('Artículo ' + d.kb + ' enviado a ' + t.contact.split(' ')[0] + '.');
    commit();
  },
  'ev-open': d => { ui.modal = { type: 'ev', id: d.id, ev: d.ev, back: null }; render(); },
});
