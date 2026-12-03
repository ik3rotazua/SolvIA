// Panel: indicadores de los cuatro flujos, reglas de escalado (con simulador y aprendizaje
// de las correcciones humanas) y estado de la integración con las herramientas de ticketing.
import {
  h, $, icono, repintar, espera, api, conectarVivo, fijarIdentidad, cargarArranque, CFG, equipo, etiquetaEquipo,
  hora, cuando, duracion, aviso, avisoError,
} from '/comun/nucleo.js';

const app = $('#app');
const PESTANAS = [['resumen', 'Resumen', 'barras'], ['reglas', 'Reglas de escalado', 'reglas'], ['integracion', 'Integración con ticketing', 'enlace']];
const FLUJOS = {
  A: ['Resuelto en el CAU', ['Cliente', 'CAU', 'Resuelto']],
  B: ['Escalado dentro de Servicios Gestionados', ['Cliente', 'CAU', 'Soporte N2', 'Resuelto']],
  C: ['Escalado a otro departamento', ['Cliente', 'CAU', 'Nivel 2 de otro dpto.', 'Resuelto']],
  D: ['Reescalado a nivel 3', ['Cliente', 'CAU', 'Nivel 2', 'Nivel 3', 'Resuelto']],
};

const S = {
  pestana: 'resumen', panel: null, reglas: null, integ: null, kb: [],
  sim: { equipo: 'cau', cliente: '', servicio: '', tipo: '', probado: '', texto: '', res: null },
  nueva: null,
};

const pestanaDeUrl = () => (PESTANAS.some(p => p[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'resumen');

async function cargar() {
  try {
    const [p, r, i] = await Promise.all([api('/api/panel'), api('/api/reglas'), api('/api/integracion')]);
    S.panel = p; S.reglas = r.reglas; S.integ = i;
  } catch (e) { avisoError(e); }
  // Los artículos solo hacen falta para el simulador de reglas («ya se probó…»).
  if (!S.kb.length) { try { S.kb = (await api('/api/kb?max=100')).articulos; } catch { /* el simulador funciona sin ellos */ } }
  pintar();
}
const recargar = espera(cargar, 300);

// ---- Resumen ----------------------------------------------------------------------------------------

const kpi = (valor, unidad, nombre, detalle) => h('div', { class: 'kpi' }, h('div', { class: 'v' }, valor, unidad && h('small', {}, ' ' + unidad)), h('div', { class: 'n' }, nombre), detalle && h('div', { class: 'd' }, detalle));
const barra = (pct, clase = '') => h('div', { class: 'barra-h ' + clase }, h('i', { style: `width:${Math.max(0, Math.min(100, pct))}%` }));

async function crearReglaDePatron(p) {
  try {
    const r = await api('/api/reglas', { metodo: 'POST', cuerpo: {
      nombre: `${p.servicioNombre} de ${p.cliente}`, prioridad: 105, aprendida: true,
      si: { cliente: [p.clienteId], servicio: [p.servicio] }, entonces: { equipo: p.elegido },
      porque: `Aprendida de ${p.veces} correcciones de los técnicos: ${p.motivo}`,
    } });
    aviso(`Regla ${r.id} creada. La próxima propuesta ya irá a ${p.elegidoEtiqueta}.`, { tipo: 'ok' });
    cargar();
  } catch (e) { avisoError(e); }
}

function vistaResumen() {
  const p = S.panel;
  if (!p) return h('div', { class: 'cargando' }, 'Cargando…');
  const i = p.indicadores;
  const maxCarga = Math.max(1, ...p.carga.map(c => c.abiertos));
  const maxCanal = Math.max(1, ...p.canales.map(c => c.casos));
  return [
    h('div', { class: 'titulo-s' }, 'De un vistazo', h('small', { class: 'tenue' }, `${p.totales.casos} casos · ${p.totales.abiertos} abiertos ahora (${p.totales.enN1} en nivel 1, ${p.totales.enN2} en nivel 2, ${p.totales.enN3} en nivel 3)`)),
    h('div', { class: 'kpis' },
      kpi(i.resueltoEnCau + ' %', '', 'Resuelto en el CAU', 'Casos que no necesitan escalar'),
      kpi(duracion(i.minResolucion), '', 'Tiempo medio de resolución', 'Desde la apertura'),
      kpi(duracion(i.minPrimeraRespuesta), '', 'Primera respuesta', 'Tiempo medio'),
      kpi(i.slaCumplido + ' %', '', 'Dentro de plazo', 'Resueltos antes del compromiso'),
      kpi(String(i.satisfaccion).replace('.', ','), 'de 5', 'Satisfacción', `${i.valoraciones} valoraciones de clientes`),
      kpi(i.autoservicio, 'casos', 'Evitados con la ayuda', 'El artículo lo resolvió antes de abrir caso')),

    h('div', { class: 'titulo-s' }, 'Los cuatro flujos del reto', h('small', { class: 'tenue' }, 'casos resueltos por recorrido')),
    h('div', { class: 'flujos' }, Object.entries(FLUJOS).map(([id, [nombre, camino]]) => {
      const f = p.flujos[id];
      return h('div', { class: 'flujo' },
        h('div', { class: 'fila' }, h('span', { class: 'letra' }, id), h('h3', { class: 'crece' }, nombre)),
        h('div', { class: 'camino' }, camino.map((c, k) => [k > 0 && icono('derecha', 12), h('span', { class: 'chip contorno' }, c)])),
        h('div', { class: 'fila entre' }, h('span', { class: 'num' }, f.casos, h('small', {}, ` casos · ${f.pct} %`)), h('span', { class: 'tenue', style: 'font-size:13px' }, f.casos ? duracion(f.minMedio) + ' de media' : '')),
        barra(f.pct));
    })),

    h('div', { class: 'titulo-s' }, 'Reglas y criterio humano'),
    p.patrones.map(x => h('div', { class: 'patron' },
      h('span', { class: 'avatar g', style: 'background:var(--marca);color:#fff' }, icono('rayo', 20)),
      h('div', { class: 'crece' }, h('h3', {}, `Patrón detectado: ${x.veces} correcciones iguales`),
        h('p', {}, `Los técnicos han cambiado ${x.veces} veces «${x.servicioNombre}» de ${x.cliente}: de ${x.propuestoEtiqueta} a ${x.elegidoEtiqueta}.`),
        h('p', { class: 'tenue' }, `«${x.motivo}» · casos ${x.casos.join(', ')}`)),
      h('button', { class: 'btn primario', type: 'button', onclick: () => crearReglaDePatron(x) }, icono('mas', 15), 'Convertir en regla'))),
    h('div', { class: 'kpis', style: 'margin-bottom:10px' },
      kpi(p.escalado.acierto + ' %', '', 'Propuestas aceptadas', `${p.escalado.aceptadas} de ${p.escalado.conPropuesta} escalados siguieron la regla`),
      kpi(p.escalado.corregidas, '', 'Corregidas por un técnico', 'Con su motivo, para mejorar las reglas'),
      kpi(p.escalado.conKbRevisada + ' %', '', 'Escalados con KB revisada', 'Se probó un artículo antes de escalar'),
      kpi(p.escalado.total, '', 'Escalados en total', 'Cada uno con quién, a quién y por qué'),
      kpi(p.escalado.devueltos, '', 'Devueltos al CAU', 'Un nivel 2 o 3 vio que no era suyo; se miden aparte')),
    p.correcciones.length > 0 && h('div', { class: 'tabla-caja' }, h('table', { class: 't' },
      h('thead', {}, h('tr', {}, ['Caso', 'Cuándo', 'Técnico', 'Cliente y servicio', 'Las reglas proponían', 'El técnico eligió', 'Por qué'].map(x => h('th', {}, x)))),
      h('tbody', {}, p.correcciones.map(c => h('tr', {},
        h('td', { class: 'mono' }, c.ticketId), h('td', {}, cuando(c.cuando)), h('td', {}, c.tecnico), h('td', {}, `${c.cliente} · ${c.servicioNombre}`),
        h('td', {}, `${c.propuestoEtiqueta} (${c.reglaId})`), h('td', {}, h('b', {}, c.elegidoEtiqueta)), h('td', {}, c.motivo)))))),

    h('div', { class: 'dos-col', style: 'margin-top:26px' },
      h('div', {}, h('div', { class: 'titulo-s' }, 'Casos abiertos por equipo'),
        h('div', { class: 'tarjeta lista-b' }, p.carga.map(c => h('div', { class: 'fila-b' },
          h('span', { class: 'corta', title: etiquetaEquipo(c.id) }, h('span', { class: 'chip n' + c.nivel }, 'N' + c.nivel), ' ', c.nombre),
          barra(c.abiertos / maxCarga * 100, 'n' + c.nivel), h('b', {}, c.abiertos, c.enCola ? h('span', { class: 'tenue', style: 'font-weight:500' }, ` (${c.enCola})`) : ''))),
        h('p', { class: 'tenue', style: 'font-size:12px;margin-top:8px' }, 'Entre paréntesis, los que aún no tienen técnico asignado.'))),
      h('div', {}, h('div', { class: 'titulo-s' }, 'Canales de entrada'),
        h('div', { class: 'tarjeta lista-b' }, p.canales.map(c => h('div', { class: 'fila-b' }, h('span', {}, c.nombre), barra(c.casos / maxCanal * 100), h('b', {}, c.casos)))),
        h('div', { class: 'titulo-s' }, 'Artículos que más casos evitan'),
        h('div', { class: 'tarjeta' }, p.autoservicio.map(a => h('div', { class: 'par', style: 'display:flex;justify-content:space-between;gap:10px;padding:3px 0;font-size:13.5px' }, h('span', {}, `${a.id} · ${a.titulo}`), h('b', {}, a.casos)))))),
  ];
}

// ---- Reglas -------------------------------------------------------------------------------------------

const NOMBRE_COND = { cliente: 'Cliente', contrato: 'Contrato', tipo: 'Tipo', servicio: 'Servicio', nivelOrigen: 'Desde nivel', equipoOrigen: 'Desde', prioridadCaso: 'Prioridad', palabras: 'Menciona', probado: 'Ya se probó' };

function valorCond(campo, v) {
  if (campo === 'cliente') return CFG.idx.cliente.get(v)?.nombre || v;
  if (campo === 'servicio') return CFG.idx.servicio.get(v)?.nombre || v;
  if (campo === 'tipo') return CFG.idx.tipo.get(v)?.tecnico || v;
  if (campo === 'equipoOrigen') return equipo(v)?.nombre || v;
  if (campo === 'contrato') return CFG.catalogo.contratos[v]?.nombre || v;
  if (campo === 'nivelOrigen') return 'nivel ' + v;
  return String(v);
}

async function simular() {
  const { res, ...cuerpo } = S.sim;
  try { S.sim.res = await api('/api/reglas/simular', { metodo: 'POST', cuerpo }); } catch (e) { avisoError(e); }
  pintar();
}

function formularioRegla() {
  const n = S.nueva;
  const sel = (campo, nombre, opciones, vacio) => h('label', { class: 'campo' }, h('span', {}, nombre),
    h('select', { value: n[campo], dataset: { fk: 'nr-' + campo }, onchange: e => { n[campo] = e.target.value; } }, h('option', { value: '' }, vacio), opciones.map(([id, t]) => h('option', { value: id }, t))));
  return h('div', { class: 'tarjeta', style: 'margin-top:12px' },
    h('h3', {}, 'Nueva regla'),
    h('div', { class: 'rejilla-f' },
      h('label', { class: 'campo' }, h('span', {}, 'Nombre'), h('input', { type: 'text', value: n.nombre, dataset: { fk: 'nr-nombre' }, oninput: e => { n.nombre = e.target.value; } })),
      sel('cliente', 'Si el cliente es', CFG.clientes.map(c => [c.id, c.nombre]), 'Cualquiera'),
      sel('servicio', 'y el servicio es', CFG.catalogo.servicios.map(s => [s.id, s.nombre]), 'Cualquiera'),
      sel('tipo', 'y el tipo es', CFG.catalogo.tipos.map(s => [s.id, s.tecnico]), 'Cualquiera'),
      sel('nivel', 'y viene de', [['1', 'Nivel 1'], ['2', 'Nivel 2'], ['3', 'Nivel 3']], 'Cualquier nivel'),
      h('label', { class: 'campo' }, h('span', {}, 'o el texto menciona'), h('input', { type: 'text', placeholder: 'palabras separadas por comas', value: n.palabras, dataset: { fk: 'nr-palabras' }, oninput: e => { n.palabras = e.target.value; } })),
      sel('destino', 'entonces va a', CFG.equipos.map(e => [e.id, etiquetaEquipo(e.id)]), 'Elige equipo'),
      h('label', { class: 'campo' }, h('span', {}, 'Prioridad de la regla'), h('input', { type: 'text', value: n.prioridad, dataset: { fk: 'nr-prio' }, oninput: e => { n.prioridad = e.target.value; } }))),
    h('label', { class: 'campo', style: 'margin-top:10px' }, h('span', {}, 'Por qué (se enseña al técnico junto a la propuesta)'), h('input', { type: 'text', value: n.porque, dataset: { fk: 'nr-porque' }, oninput: e => { n.porque = e.target.value; } })),
    h('div', { class: 'fila' },
      h('button', { class: 'btn primario', type: 'button', onclick: async () => {
        const si = {};
        if (n.cliente) si.cliente = [n.cliente];
        if (n.servicio) si.servicio = [n.servicio];
        if (n.tipo) si.tipo = [n.tipo];
        if (n.nivel) si.nivelOrigen = [Number(n.nivel)];
        if (n.palabras.trim()) si.palabras = n.palabras.split(',').map(x => x.trim()).filter(Boolean);
        try {
          const r = await api('/api/reglas', { metodo: 'POST', cuerpo: { nombre: n.nombre, prioridad: n.prioridad, si, entonces: { equipo: n.destino }, porque: n.porque } });
          aviso(`Regla ${r.id} creada.`, { tipo: 'ok' });
          S.nueva = null;
          cargar();
        } catch (e) { avisoError(e); }
      } }, 'Guardar regla'),
      h('button', { class: 'btn', type: 'button', onclick: () => { S.nueva = null; pintar(); } }, 'Cancelar')));
}

function vistaReglas() {
  if (!S.reglas) return h('div', { class: 'cargando' }, 'Cargando…');
  const s = S.sim;
  const sel = (campo, nombre, opciones, vacio) => h('label', { class: 'campo' }, h('span', {}, nombre),
    h('select', { value: s[campo], dataset: { fk: 'sim-' + campo }, onchange: e => { s[campo] = e.target.value; simular(); } }, vacio && h('option', { value: '' }, vacio), opciones.map(([id, t]) => h('option', { value: id }, t))));
  const r = s.res;
  return [
    h('div', { class: 'titulo-s' }, 'Simulador', h('small', { class: 'tenue' }, 'Escribe un caso y mira qué propondría la app, y por qué')),
    h('div', { class: 'tarjeta' },
      h('div', { class: 'rejilla-f' },
        sel('equipo', 'El caso está en', CFG.equipos.map(e => [e.id, etiquetaEquipo(e.id)])),
        sel('cliente', 'Cliente', CFG.clientes.map(c => [c.id, c.nombre]), 'Cualquiera'),
        sel('servicio', 'Servicio', CFG.catalogo.servicios.map(x => [x.id, x.nombre]), 'Deducir del texto'),
        sel('tipo', 'Tipo', CFG.catalogo.tipos.map(x => [x.id, x.tecnico]), 'Deducir del texto'),
        S.kb.length > 0 && sel('probado', 'Ya se probó el artículo', S.kb.map(k => [k.id, `${k.id} · ${k.titulo}`]), 'Ninguno')),
      h('label', { class: 'campo', style: 'margin-top:10px' }, h('span', {}, 'Lo que cuenta el cliente'),
        h('textarea', { placeholder: 'Por ejemplo: nos ha llegado un correo sospechoso pidiendo cambiar la cuenta del banco', value: s.texto, dataset: { fk: 'sim-texto' }, oninput: e => { s.texto = e.target.value; simularLento(); } })),
      r && h('div', { class: 'resultado-sim' },
        h('div', { class: 'fila envuelve', style: 'margin-bottom:8px' },
          h('span', { class: 'chip contorno' }, 'Servicio: ' + valorCond('servicio', r.clasificacion.servicio) + (r.clasificacion.deducida.servicio ? ' (deducido)' : '')),
          h('span', { class: 'chip contorno' }, 'Tipo: ' + valorCond('tipo', r.clasificacion.tipo) + (r.clasificacion.deducida.tipo ? ' (deducido)' : '')),
          h('span', { class: 'chip ' + r.clasificacion.prioridad }, r.clasificacion.prioridad)),
        r.principal
          ? [h('div', { class: 'fila envuelve' }, h('span', { class: 'chip marca' }, icono('reglas', 12), 'Propuesta'), h('span', { class: 'dest' }, r.principal.destinoEtiqueta)),
            h('p', { style: 'margin-top:4px' }, `${r.principal.reglaId} · ${r.principal.nombre} · porque ${r.principal.motivos.join(' y ')}`),
            r.principal.porque && h('p', { class: 'tenue' }, r.principal.porque),
            r.alternativas.length > 0 && h('p', { class: 'tenue', style: 'margin-top:6px' }, 'Alternativas: ' + r.alternativas.map(a => `${a.destinoEtiqueta} (${a.reglaId})`).join(' · '))]
          : h('p', {}, 'Ninguna regla propone destino desde ese equipo: decide el técnico.'),
        r.kb.length > 0 && h('p', { style: 'margin-top:8px' }, icono('libro', 14), ' Antes de escalar se propondría: ', r.kb.map(k => `${k.id} «${k.titulo}»`).join(' · ')))),

    h('div', { class: 'titulo-s' }, `Reglas (${S.reglas.length})`, h('small', { class: 'tenue' }, 'Se evalúan de mayor a menor prioridad; gana la primera que cumple'),
      h('span', { class: 'crece' }), !S.nueva && h('button', { class: 'btn peq', type: 'button', onclick: () => { S.nueva = { nombre: '', cliente: '', servicio: '', tipo: '', nivel: '', palabras: '', destino: '', prioridad: '105', porque: '' }; pintar(); } }, icono('mas', 14), 'Nueva regla')),
    S.nueva && formularioRegla(),
    h('div', { class: 'tabla-caja', style: 'margin-top:10px' }, h('table', { class: 't t-reglas' },
      h('thead', {}, h('tr', {}, ['Prioridad', 'Regla', 'Si…', 'Entonces va a', 'Uso', 'Activa'].map(x => h('th', {}, x)))),
      h('tbody', {}, S.reglas.map(x => h('tr', { class: x.activa === false ? 'apagada' : '' },
        h('td', {}, h('b', {}, x.prioridad)),
        h('td', {}, h('span', { class: 'mono tenue' }, x.id), ' ', h('b', {}, x.nombre), x.origen && x.origen.tipo === 'aprendida' && [' ', h('span', { class: 'chip marca' }, icono('rayo', 11), 'Aprendida')],
          x.porque && h('div', { class: 'tenue', style: 'font-size:12.5px;margin-top:2px' }, x.porque)),
        h('td', {}, h('div', { class: 'cond' }, Object.keys(x.si || {}).length ? Object.entries(x.si).map(([campo, lista]) => h('span', { class: 'chip contorno' }, `${NOMBRE_COND[campo] || campo}: ${lista.map(v => valorCond(campo, v)).join(' o ')}`)) : h('span', { class: 'tenue' }, 'siempre'))),
        h('td', {}, h('span', { class: 'chip n' + equipo(x.entonces.equipo).nivel }, 'N' + equipo(x.entonces.equipo).nivel), ' ', equipo(x.entonces.equipo).nombre),
        h('td', {}, x.uso.propuestas ? `${x.uso.aceptadas} de ${x.uso.propuestas} aceptadas` : h('span', { class: 'tenue' }, 'sin uso')),
        h('td', {}, h('button', { class: 'interruptor' + (x.activa !== false ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': String(x.activa !== false), 'aria-label': 'Regla activa',
          onclick: async () => { try { await api('/api/reglas/' + x.id, { metodo: 'PATCH', cuerpo: { activa: x.activa === false } }); cargar(); } catch (e) { avisoError(e); } } }))))))),
  ];
}
const simularLento = espera(simular, 350);

// ---- Integración ---------------------------------------------------------------------------------------

function vistaIntegracion() {
  const i = S.integ;
  if (!i) return h('div', { class: 'cargando' }, 'Cargando…');
  const mal = i.estado !== 'conectado';
  return [
    h('div', { class: 'titulo-s' }, 'Conector'),
    h('div', { class: 'tarjeta estado-int' },
      h('span', { class: 'semaforo' + (mal ? ' mal' : '') }),
      h('div', { class: 'crece' },
        h('b', { style: 'font-size:16px' }, mal ? 'La herramienta de ticketing no responde: reintentando' : 'Conectado y al día'),
        h('div', { class: 'tenue' }, `${i.herramientas.length} herramientas (${i.herramientas.map(x => x.nombre).join(', ')}) · ${i.base}`),
        h('div', { class: 'tenue', style: 'font-size:12.5px' }, 'La app es la cara hacia el cliente; cada caso se crea y se mantiene al día en la herramienta de ticketing de ese cliente. Aquí las tres son simuladores: para conectar las reales hay que escribir el adaptador de cada una (cuatro funciones).')),
      h('a', { class: 'btn', href: '/ticketing/', target: '_blank', rel: 'noopener' }, icono('externo', 15), 'Abrir las herramientas'),
      h('button', { class: 'btn ' + (i.caida ? 'exito' : ''), type: 'button', onclick: async () => { try { S.integ = await api('/api/integracion/caida', { metodo: 'POST', cuerpo: { activa: !i.caida } }); pintar(); } catch (e) { avisoError(e); } } },
        icono(i.caida ? 'check' : 'alerta', 15), i.caida ? 'Restablecer las herramientas' : 'Simular una caída')),
    h('div', { class: 'kpis', style: 'margin-top:10px' },
      kpi(`${i.totales.sincronizados} de ${i.totales.casos}`, '', 'Casos con ticket externo', 'Un único ticket por caso'),
      kpi(i.totales.enviados, '', 'Llamadas correctas', 'En esta sesión'),
      kpi(i.totales.msMedio, 'ms', 'Tiempo medio de respuesta', 'De las API de ticketing'),
      kpi(i.cola.length, '', 'Pendientes en cola', i.cola.length ? 'Se envían solos al recuperar la conexión' : 'Nada pendiente')),

    h('div', { class: 'titulo-s' }, 'Una herramienta por cliente', h('small', { class: 'tenue' }, 'se elige en config/clientes.json')),
    h('div', { class: 'kpis' }, i.herramientas.map(x => h('div', { class: 'kpi' },
      h('div', { class: 'v' }, x.casos, h('small', {}, ' casos')),
      h('div', { class: 'n' }, x.nombre, x.pendiente && [' ', h('span', { class: 'chip contorno', title: 'No conocemos su API: los nombres de campo son genéricos hasta confirmarlos' }, 'vocabulario por confirmar')]),
      h('div', { class: 'd' }, x.clientes.length ? x.clientes.join(', ') : 'Ningún cliente la usa'),
      h('a', { class: 'enl', style: 'font-size:12.5px', href: '/ticketing/', target: '_blank', rel: 'noopener' }, 'Simulada')))),

    i.cola.length > 0 && [
      h('div', { class: 'titulo-s' }, 'Cola pendiente'),
      h('div', { class: 'tabla-caja' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['Caso', 'Operación', 'En cola desde', 'Intentos', 'Último error'].map(x => h('th', {}, x)))),
        h('tbody', {}, i.cola.map(j => h('tr', {}, h('td', { class: 'mono' }, j.ticketId), h('td', {}, j.nombre), h('td', {}, hora(j.creado)), h('td', {}, j.intentos), h('td', { class: 'mal-txt' }, j.error || '')))))),
    ],

    h('div', { class: 'titulo-s' }, 'Qué campo va a cuál', h('small', { class: 'tenue' }, 'el mismo caso, con el vocabulario de cada herramienta')),
    h('div', { class: 'tabla-caja' }, h('table', { class: 't' },
      h('thead', {}, h('tr', {}, i.mapeo.columnas.map(x => h('th', {}, x)))),
      h('tbody', {}, i.mapeo.filas.map(([nombre, ...campos]) => h('tr', {}, h('td', {}, nombre), campos.map(x => h('td', { class: 'mono' }, x))))))),

    h('div', { class: 'titulo-s' }, 'Registro de llamadas'),
    h('div', { class: 'tabla-caja' }, i.registro.length ? h('table', { class: 't' },
      h('thead', {}, h('tr', {}, ['Hora', 'Herramienta', 'Operación', 'Caso', 'Ticket', 'HTTP', 'ms'].map(x => h('th', {}, x)))),
      h('tbody', {}, i.registro.map(r => h('tr', {}, h('td', {}, hora(r.cuando)), h('td', {}, r.herramienta || '—'),
        h('td', {}, r.nombre, h('div', { class: 'tenue corta', style: 'font-size:12px;max-width:420px' }, r.detalle)),
        h('td', { class: 'mono' }, r.ticketId), h('td', { class: 'mono' }, r.externoId || '—'), h('td', { class: r.ok ? 'ok-txt' : 'mal-txt' }, r.http || 'sin respuesta'), h('td', {}, r.ms)))))
      : h('div', { class: 'vacio' }, 'Aún no hay llamadas en esta sesión. Abre o mueve un caso y aparecerán aquí.')),
  ];
}

// ---- Arranque ----------------------------------------------------------------------------------------

function pintar() {
  if (!CFG.listo) return;
  repintar(app, () => [
    h('header', { class: 'sup' },
      h('a', { class: 'logo', href: '/' }, h('span', { class: 'logo-marca' }, icono('logo', 15)), CFG.marca.nombre, h('small', {}, 'Panel')),
      h('span', { class: 'crece' }),
      h('a', { class: 'enl', href: '/cliente/' }, 'App del cliente'), h('a', { class: 'enl', href: '/tecnico/' }, 'Consola técnica'),
      h('a', { class: 'enl', href: '/ticketing/', target: '_blank', rel: 'noopener' }, 'Ticketing'), h('a', { class: 'enl', href: '/' }, 'Demo')),
    h('div', { class: 'banda' }),
    h('div', { class: 'hoja' },
      h('div', { class: 'pestanas' }, PESTANAS.map(([id, nombre, ic]) => h('button', { class: 'pestana' + (S.pestana === id ? ' activa' : ''), type: 'button', onclick: () => { location.hash = id; } }, icono(ic, 15), ' ', nombre))),
      S.pestana === 'reglas' ? vistaReglas() : S.pestana === 'integracion' ? vistaIntegracion() : vistaResumen()),
  ]);
}

async function iniciar() {
  try { await cargarArranque(); } catch { app.replaceChildren(h('div', { class: 'cargando' }, 'No se pudo conectar con el servidor.')); return; }
  fijarIdentidad({ rol: 'agente', id: CFG.agentes[0].id });
  S.pestana = pestanaDeUrl();
  window.addEventListener('hashchange', () => { S.pestana = pestanaDeUrl(); pintar(); });
  conectarVivo({ alRecibir: m => { if (['ticket', 'integracion', 'reglas', 'reinicio'].includes(m.t)) recargar(); }, alConectar: cargar });
}

iniciar();
