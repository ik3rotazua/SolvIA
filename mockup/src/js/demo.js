// Guion de demo: los cuatro flujos de la sección 03 del reto, paso a paso.
// Cada paso se puede hacer a mano en la app o con el botón «Hacer este paso».

const RES = t => !!t && t.status === 'resolved';
const HOPS = t => (t ? pathOf(t).length : 0);

function demoCreate(f) {
  const s = FLOW_SEEDS[f];
  const t = createTicket({ channel: s.channel, service: s.service, title: s.title, desc: s.desc, blocking: s.blocking, evidence: s.evidence, scenario: f, script: s.script });
  ui.phone.tab = 'home'; phGoCase(t.id); focusConsole('cau', t.id);
}
function demoEscalate(t) {
  const sc = (t.script && t.script[t.team]) || {};
  kbFor(t).filter(x => x.score >= KB_STRONG && !t.kb[x.a.id]).forEach(x => markKb(t, x.a.id, 'tried', t.team));
  if (sc.note) addNote(t, t.team, sc.note);
  if (sc.reclass) reclassify(t, sc.reclass, t.team);
  const r = propose(t), to = r ? r.to : 'sgn2';
  escalate(t, { to, reason: sc.reason || 'Requiere la revisión de un equipo especialista.' });
  focusConsole(to, t.id);
}
function demoResolve(t) {
  const sc = (t.script && t.script[t.team]) || {};
  focusConsole(t.team, t.id);
  if (sc.note) addNote(t, t.team, sc.note);
  resolveTicket(t, { solution: sc.solution || 'Incidencia resuelta y verificada con el cliente.', kbId: t.kb[sc.kb] === 'applied' ? sc.kb : null });
}

const FLOWS = {
  A: { name: 'Resuelto en el CAU', route: 'Cliente → CAU (N1) → resuelto', steps: [
    { who: 'cliente', text: 'Ana llama al CAU. La llamada abre el ticket sola, sin formularios.', done: t => !!t, run: () => demoCreate('A') },
    { who: 'cau', text: 'El CAU encuentra la solución en la base de conocimiento y la aplica durante la llamada.', done: t => !!t && (Object.keys(t.kb).length > 0 || RES(t)),
      run: t => { focusConsole('cau', t.id); markKb(t, 'KB-0112', 'applied', 'cau'); addMessage(t, 'tech', t.script.cau.msg, 'cau'); } },
    { who: 'cau', text: 'El CAU cierra el caso. Ana lo ve resuelto en su app al momento.', done: RES, run: demoResolve },
  ] },
  B: { name: 'Escalado en Servicios Gestionados', route: 'Cliente → CAU (N1) → N2 de Servicios Gestionados → resuelto', steps: [
    { who: 'cliente', text: 'Ana abre el caso desde la app y adjunta una captura.', done: t => !!t, run: () => demoCreate('B') },
    { who: 'cau', text: 'El CAU prueba el artículo sugerido, no basta, y escala. La regla propone el nivel 2 del propio departamento.', done: t => HOPS(t) >= 2 || RES(t), run: demoEscalate },
    { who: 'sgn2', text: 'Soporte Avanzado recibe el caso con todo su contexto y lo resuelve.', done: RES, run: demoResolve },
  ] },
  C: { name: 'Escalado a otro departamento', route: 'Cliente → CAU (N1) → N2 de otro departamento → resuelto', steps: [
    { who: 'cliente', text: 'Ana escribe por WhatsApp con la gráfica de rendimiento.', done: t => !!t, run: () => demoCreate('C') },
    { who: 'cau', text: 'El CAU ve que es un caso de cloud: la regla «Servicio = Cloud» lo envía al equipo de Cloud de Sistemas IT.', done: t => HOPS(t) >= 2 || RES(t), run: demoEscalate },
    { who: 'cloud', text: 'Cloud (otro departamento) lo resuelve sobre el mismo ticket.', done: RES, run: demoResolve },
  ] },
  D: { name: 'Reescalado a nivel 3', route: 'Cliente → CAU (N1) → N2 de otro departamento → N3 → resuelto', steps: [
    { who: 'cliente', text: 'Ana abre el caso por chat con dos evidencias: la captura del error y el registro de actividad.', done: t => !!t, run: () => demoCreate('D') },
    { who: 'cau', text: 'Videollamada: el CAU ve el error con la cámara de Ana, señala en pantalla y guarda una captura como evidencia.',
      done: t => !!t && (t.events.some(e => e.kind === 'video') || HOPS(t) >= 2 || RES(t)),
      btn: () => (db.video && db.video.status === 'active' ? 'Guardar captura y colgar' : 'Iniciar la videollamada'),
      run: t => {
        focusConsole('cau', t.id); phGoCase(t.id);
        if (db.video && db.video.status === 'active') { videoShot(camFrame()); videoEnd(); stopCam(); }
        else db.video = { ticketId: t.id, status: 'active', from: 'tech', team: 'cau', startedAt: Date.now(), shots: 0, pointer: { x: 60, y: 46 } };
      } },
    { who: 'cau', text: 'La base de conocimiento no lo resuelve. El CAU escala y la regla propone Cloud (Sistemas IT).', done: t => HOPS(t) >= 2 || RES(t), run: demoEscalate },
    { who: 'cloud', text: 'Cloud revisa el registro que ya adjuntó Ana, descubre que es un tema de seguridad, reclasifica y reescala a nivel 3.', done: t => HOPS(t) >= 3 || RES(t), run: demoEscalate },
    { who: 'seg', text: 'Seguridad (N3) recibe historial, evidencias y notas completos y lo resuelve. Ana no ha repetido nada.', done: RES, run: demoResolve },
  ] },
};

function flowState(f) {
  const t = flowTicket(f), steps = FLOWS[f].steps;
  const i = steps.findIndex(s => !s.done(t));
  return { t, i, total: steps.length, complete: i === -1 };
}

function renderGuide() {
  const keys = Object.keys(FLOWS);
  let h = '<div class="guide"><div class="g-flows"><span class="g-label">' + ICON('play', 11) + 'Guion de demo</span>' +
    keys.map(f => { const st = flowState(f); return '<button class="g-flow' + (db.flow === f ? ' on' : '') + (st.complete ? ' done' : '') + '" data-act="flow" data-f="' + f + '" title="' + FLOWS[f].route + '"><b>' + (st.complete ? ICON('check', 12) : f) + '</b><span>' + FLOWS[f].name + '</span></button>'; }).join('') + '</div>';
  if (!db.flow) return h + '<div class="g-step"><span class="g-text idle">Elige un flujo para recorrerlo paso a paso, o usa la app libremente: todo lo que ves es interactivo.</span></div></div>';
  const fl = FLOWS[db.flow], st = flowState(db.flow);
  const dots = fl.steps.map((s, i) => '<i class="' + (st.complete || i < st.i ? 'done' : i === st.i ? 'cur' : '') + '"></i>').join('');
  if (st.complete) {
    const next = keys.find(f => !flowState(f).complete);
    return h + '<div class="g-step"><span class="g-dots">' + dots + '</span><span class="g-text"><b>Flujo ' + db.flow + ' completado.</b> ' + fl.route + '</span></div>' +
      '<div class="g-actions">' + (next ? '<button class="btn btn-accent" data-act="flow" data-f="' + next + '">Siguiente: flujo ' + next + ICON('right') + '</button>' : '<span class="g-allok">' + ICON('checkc', 15) + 'Los cuatro flujos, de principio a fin</span>') +
      '<button class="iconbtn dark" data-act="flow-reset" title="Repetir este flujo">' + ICON('refresh', 15) + '</button></div></div>';
  }
  const s = fl.steps[st.i], who = s.who === 'cliente' ? 'Cliente' : teamShort(s.who), lvl = s.who === 'cliente' ? 0 : TEAMS[s.who].level;
  return h + '<div class="g-step"><span class="g-dots">' + dots + '</span><span class="g-who lvl' + lvl + '">' + who + '</span><span class="g-text"><b>Paso ' + (st.i + 1) + ' de ' + st.total + '.</b> ' + s.text + '</span></div>' +
    '<div class="g-actions"><button class="btn btn-accent" data-act="flow-run">' + ICON('play', 13) + (s.btn ? s.btn() : 'Hacer este paso') + '</button>' +
    (st.t ? '<button class="iconbtn dark" data-act="flow-reset" title="Repetir este flujo">' + ICON('refresh', 15) + '</button>' : '') + '</div></div>';
}

Object.assign(ACTIONS, {
  'flow': d => {
    db.flow = db.flow === d.f ? null : d.f;
    const t = db.flow && flowTicket(db.flow);
    if (t) { phGoCase(t.id); focusConsole(t.team, t.id); }
    commit();
  },
  'flow-run': () => {
    const st = flowState(db.flow);
    if (st.complete) return;
    ui.modal = null;
    FLOWS[db.flow].steps[st.i].run(st.t);
    commit();
  },
  'flow-reset': () => {
    const t = flowTicket(db.flow);
    if (t) {
      if (db.video && db.video.ticketId === t.id) { db.video = null; stopCam(); }
      db.tickets = db.tickets.filter(x => x.id !== t.id);
      if (ui.selected === t.id) ui.selected = null;
      if (ui.phone.ticketId === t.id) Object.assign(ui.phone, { screen: 'home', tab: 'home', ticketId: null });
      ui.modal = null;
    }
    commit();
  },
});
