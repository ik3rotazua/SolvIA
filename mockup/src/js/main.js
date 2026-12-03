// Arranque, bucle de render y delegación de eventos.

let CAM = null;       // cámara real (opcional) durante la videollamada
let pushTimer = null;

function startCam() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('Este navegador no permite usar la cámara aquí: se mantiene la imagen simulada.'); render(); return; }
  navigator.mediaDevices.getUserMedia({ video: true }).then(s => { CAM = s; render(); })
    .catch(() => { toast('No se pudo acceder a la cámara: se mantiene la imagen simulada.'); render(); });
}
function stopCam() { if (CAM) { CAM.getTracks().forEach(t => t.stop()); CAM = null; } }
function camFrame() {
  const v = document.querySelector('video[data-cam]');
  if (!CAM || !v || !v.videoWidth) return null;
  const c = document.createElement('canvas');
  c.width = 640; c.height = Math.round(640 * v.videoHeight / v.videoWidth);
  try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.7); } catch (e) { return null; }
}

function commit() { save(); render(); }

// Otra ventana puede haber reiniciado o movido un ticket mientras aquí había algo abierto sobre él:
// se sueltan las referencias que ya no valen para que la pantalla no se quede colgada.
function prune() {
  const m = ui.modal;
  if (m && m.type !== 'kb') {
    const t = T(m.id);
    const gone = !t || (m.type === 'ev' ? !t.evidence.some(e => e.id === m.ev) : t.status !== 'open' || t.team !== ui.role);
    if (gone) ui.modal = null;
  } else if (m && m.id && !T(m.id)) { m.id = null; m.back = null; }
  if (ui.selected && !T(ui.selected)) ui.selected = null;
  if (db.video && !T(db.video.ticketId)) db.video = null;
}

function renderTop() {
  const vb = (id, icon, label) => '<button class="' + (ui.view === id ? 'on' : '') + '" data-act="view" data-v="' + id + '">' + ICON(icon, 14) + '<span>' + label + '</span></button>';
  return '<header class="top"><div class="brand"><span class="logo">' + ICON('headphones', 16) + '</span><b>Integra</b><span>Atención Técnica</span><em class="tag">Mockup · datos ficticios</em></div>' +
    '<div class="seg dark views">' + vb('split', 'split', 'Vista dividida') + vb('client', 'smartphone', 'App del cliente') + vb('console', 'monitor', 'Consola técnica') + '</div>' +
    '<div class="top-r"><button class="btn btn-dark' + (ui.guide ? ' on' : '') + '" data-act="guide-toggle">' + ICON('play', 13) + '<span>Guion de demo</span></button><button class="btn btn-dark" data-act="reset-all" title="Volver al estado inicial">' + ICON('refresh', 13) + '<span>Reiniciar</span></button></div></header>';
}

function render() {
  const app = document.getElementById('app'), now = Date.now();
  prune();
  const sc = {};
  app.querySelectorAll('[data-scroll]').forEach(el => { sc[el.dataset.scroll] = { top: el.scrollTop, count: el.dataset.count, atBottom: el.scrollHeight - el.scrollTop - el.clientHeight < 40 }; });
  const ae = document.activeElement, fkey = ae && ae.dataset ? ae.dataset.model : null, caret = fkey ? ae.selectionStart : null;

  const client = '<section class="pane pane-client"><div class="pane-cap">' + ICON('smartphone', 13) + '<b>Lo que ve el cliente</b><em>App de Atención Técnica</em></div>' + renderPhone() + '</section>';
  const cons = '<section class="pane pane-console"><div class="pane-cap">' + ICON('headphones', 13) + '<b>Lo que ve el técnico</b><em>Consola de atención · sincronizada con ticketing</em></div>' + renderConsole() + '</section>';
  app.innerHTML = renderTop() + '<main class="stage stage-' + ui.view + '">' + (ui.view !== 'console' ? client : '') + (ui.view !== 'client' ? cons : '') + '</main>' + (ui.guide ? renderGuide() : '') + renderModal();

  app.querySelectorAll('[data-scroll]').forEach(el => {
    const s = sc[el.dataset.scroll];
    if (el.dataset.bottom) el.scrollTop = (!s || s.count !== el.dataset.count || s.atBottom) ? el.scrollHeight : s.top;
    else if (s) el.scrollTop = s.top;
  });
  if (fkey) {
    const n = app.querySelector('[data-model="' + fkey + '"]');
    if (n) { n.focus(); try { n.setSelectionRange(caret, caret); } catch (e) { /* no admite selección */ } }
  }
  if (CAM) app.querySelectorAll('video[data-cam]').forEach(v => { v.srcObject = CAM; });
  if (db.push && db.push.at > ui.pushSeen && now - db.push.at <= 7000) {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(render, 7050 - (now - db.push.at));
  }
  tick();
}

function tick() {
  document.querySelectorAll('[data-timer]').forEach(el => {
    el.textContent = mmss(Math.max(0, Math.round((Date.now() - Number(el.dataset.timer)) / 1000)));
  });
}

function handleFile(el) {
  const f = el.files && el.files[0];
  if (!f) return;
  const size = f.size > 1048576 ? (f.size / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB';
  const done = src => {
    const e = { kind: src ? 'img' : 'doc', name: f.name, size, src };
    if (el.dataset.file === 'draft') { ui.phone.draft.evidence.push(e); render(); }
    else { const t = T(ui.phone.ticketId); addEvidence(t, e, t.contact, 'cliente'); commit(); }
  };
  if (/^image\//.test(f.type)) { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(f); } else done(null);
}

const CHANGES = {
  'esc-type': v => { ui.modal.etype = v; ui.modal.to = null; render(); },
  'res-kb': v => { ui.modal.kb = v; },
  'sim': (v, d) => { ui.sim[d.key] = v; render(); },
};

Object.assign(ACTIONS, {
  'view': d => { ui.view = d.v; render(); },
  'guide-toggle': () => { ui.guide = !ui.guide; render(); },
  'reset-all': () => {
    stopCam();
    db = seedDb();
    Object.assign(ui, { role: 'cau', ctab: 'queue', selected: null, filter: 'all', compose: 'public', modal: null, model: {}, toast: null, pushSeen: 0 });
    Object.assign(ui.phone, { tab: 'home', screen: 'home', ticketId: null, ctab: 'status', draft: null, overlay: null });
    commit();
  },
});

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || (el.dataset.self && e.target !== el)) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.model) {
    ui.model[el.dataset.model] = el.value;
    if (el.dataset.req) { const b = document.getElementById(el.dataset.req); if (b) b.disabled = el.value.trim().length < 5 || b.dataset.block === '1'; }
  }
  if (el.dataset.filter) {
    const q = norm(el.value);
    document.querySelectorAll('#' + el.dataset.filter + ' [data-text]').forEach(n => { n.hidden = !!q && !n.dataset.text.includes(q); });
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (!el.dataset) return;
  if (el.dataset.change && CHANGES[el.dataset.change]) CHANGES[el.dataset.change](el.value, el.dataset);
  if (el.dataset.file) handleFile(el);
});
document.addEventListener('keydown', e => {
  const d = e.target && e.target.dataset;
  if (e.key === 'Enter' && !e.shiftKey && d && d.enter) { e.preventDefault(); ACTIONS[d.enter]({}, e.target, e); }
  if (e.key === 'Escape' && ui.modal) { closeModal(); render(); }
});
window.addEventListener('storage', e => { if (e.key === LS_KEY) { const o = load(); if (o) { db = o; render(); } } });
setInterval(tick, 1000);

// Si hay una videollamada en curso se conserva (así una segunda ventana puede unirse a ella),
// salvo que venga de una sesión anterior: esa se descarta para no abrir la demo con una llamada colgada.
db = load() || seedDb();
if (db.video && Date.now() - (db.video.startedAt || db.video.at || 0) > 30 * 60000) db.video = null;
if (window.innerWidth < 1100) ui.view = 'client';
save();
render();
