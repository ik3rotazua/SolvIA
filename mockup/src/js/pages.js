// Consola: base de conocimiento, reglas de escalado, integraciones y panel de vídeo.

function conKb() {
  const sel = kbById(ui.kbSel) || KB[0];
  return '<div class="page page-kb"><div class="kb-list" data-scroll="kb-list"><div class="page-h"><h2>Base de conocimiento</h2><span class="muted">' + KB.length + ' artículos</span></div>' +
    '<label class="search">' + ICON('search', 15) + '<input placeholder="Buscar por síntoma o palabra clave…" data-filter="con-kb"></label><div id="con-kb">' +
    KB.map(a => '<button class="kbrow' + (a.id === sel.id ? ' on' : '') + '" data-act="kb-sel" data-id="' + a.id + '" data-text="' + esc(norm(a.title + ' ' + a.kw.join(' ') + ' ' + a.id)) + '"><b>' + esc(a.title) + '</b><span>' + a.id + ' · ' + SERVICES[a.service].name + ' · resolvió ' + a.solved + ' casos</span></button>').join('') +
    '</div></div><article class="kb-art" data-scroll="kb-art"><span class="mono">' + sel.id + ' · ' + SERVICES[sel.service].name + '</span><h2>' + esc(sel.title) + '</h2><p class="lead">' + esc(sel.summary) + '</p><ol class="steplist">' + sel.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
    '<p class="muted sm">La app sugiere este artículo al cliente cuando abre un caso parecido, y al técnico antes de escalar.</p></article></div>';
}

function selectHtml(attrs, options, current) {
  return '<select ' + attrs + '>' + Object.keys(options).map(k => '<option value="' + k + '"' + (String(current) === k ? ' selected' : '') + '>' + esc(options[k]) + '</option>').join('') + '</select>';
}

function conRules() {
  const s = ui.sim, r = matchRule({ client: s.client, service: s.service, type: s.type, level: Number(s.level), team: null });
  const names = o => Object.keys(o).reduce((a, k) => { a[k] = o[k].name; return a; }, {});
  return '<div class="page" data-scroll="rules"><div class="page-h"><h2>Reglas de escalado</h2><span class="muted">Se evalúan en orden: gana la primera que encaja</span></div>' +
    '<p class="lead">Las reglas <b>proponen</b> el destino por tipo de incidencia, servicio o cliente. El técnico puede corregirlo en cada escalado y queda registrado.</p>' +
    '<table class="tbl"><thead><tr><th>#</th><th>Criterio</th><th>Condición</th><th>Desde</th><th>Destino propuesto</th><th>Activa</th></tr></thead><tbody>' +
    RULES.map(x => '<tr class="' + (db.rulesOff[x.id] ? 'off' : '') + (r && r.id === x.id ? ' hit' : '') + '"><td class="mono">' + x.id + '</td><td><span class="chip chip-muted">' + x.dim + '</span></td><td>' + x.cond + '</td><td>' + x.from.map(n => 'N' + n).join(', ') + '</td>' +
      '<td><span class="jn lvl' + TEAMS[x.to].level + '"><b>' + teamShort(x.to) + '</b><em>' + TEAMS[x.to].dept + '</em></span></td>' +
      '<td><button class="switch' + (db.rulesOff[x.id] ? '' : ' on') + '" data-act="rule-toggle" data-id="' + x.id + '" title="Activar o desactivar"><i></i></button></td></tr>').join('') + '</tbody></table>' +
    '<div class="card sim"><div class="card-h">' + ICON('zap', 14) + 'Probar las reglas</div><div class="sim-row">' +
    '<label>Cliente' + selectHtml('data-change="sim" data-key="client"', names(CLIENTS), s.client) + '</label>' +
    '<label>Servicio' + selectHtml('data-change="sim" data-key="service"', names(SERVICES), s.service) + '</label>' +
    '<label>Tipo de incidencia' + selectHtml('data-change="sim" data-key="type"', TYPES, s.type) + '</label>' +
    '<label>Está en' + selectHtml('data-change="sim" data-key="level"', { 1: 'Nivel 1 (CAU)', 2: 'Nivel 2', 3: 'Nivel 3' }, s.level) + '</label></div>' +
    '<div class="sim-out">' + (r ? '<span class="rule-id">' + r.id + '</span><span>propone</span><span class="jn lvl' + TEAMS[r.to].level + '"><b>' + teamShort(r.to) + '</b><em>' + TEAMS[r.to].dept + '</em></span><p>' + r.why + '</p>'
      : '<span class="muted">Ninguna regla aplica: el técnico elige el destino a mano.</span>') + '</div></div></div>';
}

function conInteg() {
  const byCh = k => db.tickets.filter(t => t.channel === k).length;
  return '<div class="page" data-scroll="integ"><div class="page-h"><h2>Integraciones</h2><span class="muted">Un único ticket de principio a fin</span></div><div class="igrid">' +
    '<div class="card"><div class="card-h">' + ICON('link', 14) + 'Herramienta de ticketing<em class="okdot">Conectada</em></div><p class="sm">Cada caso de la app es un ticket en la herramienta corporativa. Altas, cambios de grupo, notas y adjuntos se replican al momento en los dos sentidos.</p>' +
    '<dl class="kv"><dt>Equipo que lo lleva</dt><dd>Grupo asignado</dd><dt>Historial y notas</dt><dd>Comentarios públicos y privados</dd><dt>Evidencias</dt><dd>Adjuntos</dd><dt>Motivo del escalado</dt><dd>Nota de traspaso</dd></dl></div>' +
    '<div class="card"><div class="card-h">' + ICON('chat', 14) + 'Canales de entrada<em class="okdot">6 activos</em></div><div class="chlist">' +
    Object.keys(CHANNELS).map(k => '<div>' + ICON(CHANNELS[k].icon, 14) + '<b>' + CHANNELS[k].long + '</b><span>' + plural(byCh(k), 'caso', 'casos') + '</span></div>').join('') + '</div></div>' +
    '<div class="card"><div class="card-h">' + ICON('book', 14) + 'Base de conocimiento<em class="okdot">' + KB.length + ' artículos</em></div><p class="sm">Se consulta sola en dos momentos: cuando el cliente describe el problema y antes de cada escalado.</p></div>' +
    '<div class="card"><div class="card-h">' + ICON('video', 14) + 'Vídeo bidireccional<em class="okdot">Disponible</em></div><p class="sm">Asistencia remota desde el navegador, sin instalar nada. Las capturas se guardan como evidencia del ticket.</p></div></div>' +
    '<div class="card"><div class="card-h">' + ICON('refresh', 14) + 'Actividad de sincronización con ticketing<em>en vivo</em></div><table class="tbl log"><tbody>' +
    db.syncLog.slice(0, 14).map(l => '<tr><td class="mono">' + when(l.at) + '</td><td><span class="chip ' + (l.method === 'POST' ? 'chip-ok' : 'chip-muted') + '">' + l.method + '</span></td><td class="mono">' + l.ext + '</td><td class="mono">' + l.id + '</td><td>' + esc(l.detail) + '</td></tr>').join('') + '</tbody></table></div></div>';
}

function conVideo() {
  const v = db.video;
  if (!v) return '';
  const t = T(v.ticketId);
  if (!t) return '';
  const an = once('video' + v.ticketId + v.status + (v.startedAt || v.at));
  if (v.status === 'ringing') {
    return v.from === 'client'
      ? '<div class="vring' + an + '"><span class="avatar av-client pulse">' + initials(t.contact) + '</span><div><b>' + esc(t.contact) + ' solicita videollamada</b><span>' + t.id + ' · ' + esc(CLIENTS[t.client].name) + '</span></div><button class="btn btn-sm" data-act="v-end">Rechazar</button><button class="btn btn-sm btn-ok" data-act="v-accept">' + ICON('video') + 'Atender</button></div>'
      : '<div class="vring' + an + '"><span class="avatar pulse">' + ICON('video', 16) + '</span><div><b>Llamando a ' + esc(t.contact) + '…</b><span>Esperando a que acepte en su app</span></div><button class="btn btn-sm" data-act="v-end">Cancelar</button></div>';
  }
  return '<div class="vpanel' + an + '"><div class="vp-head"><span class="rec"></span><b>Asistencia remota</b><span class="mono">' + t.id + '</span><span class="grow"></span><span class="mono" data-timer="' + v.startedAt + '">00:00</span></div>' +
    '<div class="vp-main" data-act="v-point" title="Haz clic para señalar">' + camView(v.pointer) + '<div class="vp-pip">' + ART.tech + '</div><span class="vp-tag">Cámara de ' + esc(t.contact.split(' ')[0]) + '</span></div>' +
    '<div class="vp-hint">' + ICON('target', 12) + 'Haz clic en la imagen para señalar al cliente dónde mirar.</div>' +
    '<div class="vp-bar"><button class="btn btn-sm" data-act="v-shot" title="La captura se guarda como evidencia del ticket">' + ICON('camera') + 'Captura a evidencias</button><button class="btn btn-sm btn-danger" data-act="v-end">Colgar</button></div></div>';
}

Object.assign(ACTIONS, {
  'kb-sel': d => { ui.kbSel = d.id; render(); },
  'rule-toggle': d => { if (db.rulesOff[d.id]) delete db.rulesOff[d.id]; else db.rulesOff[d.id] = true; commit(); },
  'v-start': d => {
    const t = T(d.id);
    videoStart(t, 'tech');
    // Solo el cliente del móvil de la demo puede aceptar a mano; el resto descuelga solo.
    if (t.client !== ME) setTimeout(() => { if (db.video && db.video.ticketId === t.id && db.video.status === 'ringing') { videoAccept(); commit(); } }, 1600);
    commit();
  },
  'v-accept': () => { videoAccept(); commit(); },
  'v-end': () => { const was = db.video && db.video.status === 'active'; videoEnd(); stopCam(); if (was) toast('Videollamada registrada en el historial del caso.'); commit(); },
  'v-shot': () => { videoShot(camFrame()); toast('Captura guardada como evidencia del caso.'); commit(); },
  'v-point': (d, el, e) => {
    if (!db.video) return;
    const r = el.getBoundingClientRect(), k = CAM ? 1 : 1.06; // la imagen simulada va ampliada un 6 %
    const pos = (v, size) => Math.round((50 + ((v / size * 100) - 50) / k) * 10) / 10;
    db.video.pointer = { x: pos(e.clientX - r.left, r.width), y: pos(e.clientY - r.top, r.height) };
    commit();
  },
  'cam-toggle': () => { if (CAM) { stopCam(); render(); } else startCam(); },
});
