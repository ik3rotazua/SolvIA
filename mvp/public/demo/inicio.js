// Centro de demo: punto de partida para enseñar el reto. Los cuatro flujos, las pantallas
// una lista de lo que pide el enunciado con el sitio exacto donde se ve cada cosa, y lo que
// nos contó el equipo en el cuestionario y cómo se ha aplicado.
import { h, $, icono, aviso, avisoError } from '/comun/nucleo.js';
import { FLUJOS, crearApi } from './guiones.js';

const api = crearApi('');

const PANTALLAS = [
  ['/cliente/', 'movil', 'App del cliente', 'Contacta con el CAU por seis canales, adjunta evidencias y sigue su caso: estado, equipo, nivel y plazo, en tiempo real.'],
  ['/tecnico/', 'cascos', 'Consola del técnico', 'La misma para el CAU y para los especialistas. Cola por equipo, historial completo, base de conocimiento, escalado y devolución al CAU.'],
  ['/panel/', 'barras', 'Panel de dirección', 'Indicadores de los cuatro flujos, reglas de escalado con simulador y estado de la integración con las tres herramientas.'],
  ['/ticketing/', 'enlace', 'Ticketing simulado', 'La «otra parte» de la integración: lo que llega por API a Jira, ServiceNow y EKTNET (simuladas), cada una con su vocabulario.'],
];

const REQUISITOS = [
  ['02 · Qué hay que construir', [
    ['Reglas de escalado a las áreas especialistas', 'Veintiuna reglas por tipo de incidencia, servicio, cliente, contrato, prioridad, palabras del texto o pruebas ya realizadas. Proponen destino en Servicios Gestionados o en otros departamentos y explican por qué.', '/panel/#reglas', 'Reglas y simulador'],
    ['Integración con la herramienta de ticketing', 'Conector con cola y reintentos: cada caso se crea y se actualiza por API en la herramienta de su cliente (Jira, ServiceNow o EKTNET, aquí simuladas), y las notas escritas allí vuelven por webhook. Si se cae, la app sigue.', '/panel/#integracion', 'Estado del conector'],
    ['Varios canales de contacto', 'Formulario, teléfono, WhatsApp, correo, videollamada y chat. Entre por donde entre, es el mismo tipo de caso.', '/cliente/', 'App del cliente'],
    ['Adjuntar evidencias', 'Fotos, capturas y archivos desde el móvil o pegando desde el portapapeles; el técnico añade las suyas y guarda fotogramas de la videollamada.', '/demo/?flujo=B', 'Flujo B'],
    ['Consultar la base de conocimiento', 'Veintiún artículos, cada uno con su fuente (Confluence, SharePoint, wiki interna o ticketing), en un solo buscador. Se proponen al cliente antes de abrir el caso y al técnico antes de escalar.', '/cliente/#/ayuda', 'Ayuda del cliente'],
    ['Vídeo bidireccional para asistencia remota', 'Videollamada de navegador a navegador (WebRTC), con compartir pantalla y captura como evidencia.', '/demo/?flujo=B', 'Flujo B'],
  ]],
  ['03 · Lo que implican los flujos', [
    ['Un único ticket de principio a fin', 'Mensajes, notas internas, evidencias y lo ya probado viajan con el caso al cambiar de nivel o de departamento.', '/demo/?flujo=D', 'Flujo D'],
    ['Escalado desde cualquier nivel', 'Cualquier equipo puede escalar a cualquier otro, o devolver el caso al CAU si no es suyo. Las reglas se vuelven a evaluar desde donde esté el caso.', '/demo/?flujo=D', 'Flujo D'],
    ['Motivo de cada salto', 'Cada escalado guarda quién lo hizo, a quién, por qué y qué regla se aplicó.', '/tecnico/', 'Consola'],
    ['Reglas y criterio humano', 'El técnico puede cambiar el destino propuesto explicando el motivo. Las correcciones repetidas se convierten en regla con un clic.', '/demo/?flujo=C', 'Flujo C'],
    ['El cliente siempre sabe dónde está su caso', 'Estado, equipo, nivel y plazo en su app, al momento y con un mensaje pensado para él.', '/cliente/', 'App del cliente'],
  ]],
  ['04 · Cómo sabremos que está resuelto', [
    ['Se recorren los cuatro flujos con casos de ejemplo', 'En la demo guiada y, de forma automática, con las pruebas de extremo a extremo.', '/demo/?flujo=A', 'Demo guiada'],
    ['En el flujo D el ticket llega a nivel 3 con todo', 'Historial y evidencias completos, sin que el cliente repita nada.', '/demo/?flujo=D', 'Flujo D'],
    ['Varios canales, evidencias y estado visible', 'Los cuatro flujos entran por canales distintos: teléfono, formulario, WhatsApp y correo.', '/cliente/', 'App del cliente'],
    ['Antes de escalar, la app propone artículos', 'El diálogo de escalado no deja continuar sin revisar los artículos sugeridos.', '/tecnico/', 'Consola'],
  ]],
];

// Respuestas de una persona de Soporte N2 al cuestionario del equipo. Es una sola opinión: conviene contrastarla.
const EQUIPO = [
  ['«Trabajamos con Jira, EKTNET y ServiceNow»', 'Cada cliente tiene su herramienta. El conector traduce el mismo caso al vocabulario de cada una; aquí las tres son simuladores.', '/panel/#integracion', 'Integración'],
  ['«El ticket debe vivir en la herramienta de ticketing»', 'La app es la cara hacia el cliente: todo lo que ocurre en el caso se sincroniza por el conector.', '/ticketing/', 'Ticketing simulado'],
  ['«Si un nivel 2 ve que no es suyo, lo devuelve al CAU»', 'Devolver al CAU es una acción propia: no exige revisar la base de conocimiento, no cuenta como corrección y se mide aparte.', '/tecnico/', 'Consola'],
  ['«El destino depende también de las pruebas ya realizadas»', 'Condición nueva en las reglas: si ya se aplicó un artículo sin resolverlo, el caso va a Soporte N2.', '/demo/?flujo=B', 'Flujo B'],
  ['«La prioridad y los plazos los fija el contrato»', 'Cada contrato tiene su matriz de impacto y urgencia, sus plazos y su horario.', '/cliente/', 'App del cliente'],
  ['«Hay clientes con técnico dedicado»', 'Si el técnico dedicado está en el equipo de destino, el caso le llega ya asignado.', '/tecnico/', 'Consola'],
  ['«Imprescindibles: llamada, formulario, correo y WhatsApp»', 'Los cuatro flujos de la demo entran por esos cuatro canales, y son los primeros en la app.', '/cliente/', 'App del cliente'],
  ['«La base de conocimiento está en cuatro sitios»', 'Un solo buscador; cada artículo dice de dónde sale.', '/tecnico/', 'Consola'],
  ['«Con el vídeo queremos ver el equipo físico»', 'En el flujo B el técnico ve el router por la cámara del móvil y guarda un fotograma como evidencia.', '/demo/?flujo=B', 'Flujo B'],
  ['«Lo que más duele: llega sin información y se pierden capturas, registros y notas»', 'Resumen de traspaso automático, y notas y evidencias que viajan con el caso de un nivel a otro.', '/demo/?flujo=D', 'Flujo D'],
];

async function reiniciar() {
  try {
    await api.pedir(null, 'POST', '/api/demo/reiniciar', {});
    aviso('Datos de la demo restablecidos.', { tipo: 'ok' });
  } catch (e) { avisoError(e); }
}

$('#app').replaceChildren(h('div', { class: 'hoja' },
  h('section', { class: 'heroe' },
    h('div', { class: 'ceja' }, 'Hackathon Integra · Reto 06 · App de Atención Técnica'),
    h('h1', {}, h('span', { class: 'logo-marca' }, icono('logo', 26)), 'Integra Asiste'),
    h('p', {}, 'La app con la que los clientes de Servicios Gestionados contactan con el CAU de primer nivel, con escalado a los equipos especialistas y un único ticket de principio a fin.'),
    h('div', { class: 'acciones' },
      h('a', { class: 'btn primario', href: '/demo/?flujo=A' }, icono('play', 14), 'Empezar la demo guiada'),
      h('a', { class: 'btn', href: '/cliente/' }, icono('movil', 16), 'App del cliente'),
      h('a', { class: 'btn', href: '/tecnico/' }, icono('cascos', 16), 'Consola del técnico'))),

  h('h2', { class: 'titulo-p' }, 'Los cuatro flujos, paso a paso'),
  h('div', { class: 'rejilla-4' }, FLUJOS.map(f => h('a', { class: 'tarj-flujo', href: '/demo/?flujo=' + f.id },
    h('div', { class: 'fila' }, h('span', { class: 'letra' }, f.id), h('h3', { class: 'crece' }, f.titulo)),
    h('div', { class: 'camino' }, f.recorrido.map((c, i) => [i > 0 && icono('derecha', 12), h('span', { class: 'chip contorno' }, c)])),
    h('p', {}, f.resumen),
    h('div', { class: 'fila', style: 'margin-top:10px' }, h('span', { class: 'chip marca' }, 'Entra por ' + (f.canal === 'WhatsApp' ? f.canal : f.canal.toLowerCase())), h('span', { class: 'tenue', style: 'font-size:12.5px' }, f.pasos.length + ' pasos')),
    h('div', { class: 'ir' }, 'Ver la demo', icono('flecha', 15))))),

  h('h2', { class: 'titulo-p' }, 'Las pantallas'),
  h('div', { class: 'rejilla-4' }, PANTALLAS.map(([href, ic, nombre, texto]) => h('a', { class: 'tarj-pantalla', href },
    h('div', { class: 'redondo' }, icono(ic, 20)), h('h3', {}, nombre), h('p', {}, texto)))),

  h('h2', { class: 'titulo-p' }, 'Lo que pide el reto y dónde se ve'),
  h('div', { class: 'lista-req' }, REQUISITOS.map(([grupo, lista]) => [
    h('div', { class: 'req-grupo' }, grupo),
    lista.map(([que, como, href, enlace]) => h('div', { class: 'req' },
      h('span', { class: 'ok' }, icono('check', 13)), h('b', {}, que), h('span', { class: 'como' }, como), h('a', { href }, enlace + ' →'))),
  ])),

  h('h2', { class: 'titulo-p' }, 'Lo que nos contó el equipo'),
  h('div', { class: 'lista-req' },
    h('div', { class: 'req-grupo' }, 'Cuestionario respondido por una persona de Soporte N2 · es una sola opinión, pendiente de contrastar'),
    EQUIPO.map(([que, como, href, enlace]) => h('div', { class: 'req' },
      h('span', { class: 'ok' }, icono('chat', 12)), h('b', {}, que), h('span', { class: 'como' }, como), h('a', { href }, enlace + ' →')))),

  h('div', { class: 'pie-p' },
    h('button', { class: 'btn', type: 'button', onclick: reiniciar }, icono('recargar', 15), 'Reiniciar los datos de la demo'),
    h('span', {}, 'Los cuatro flujos también se comprueban solos con ', h('code', {}, 'npm test'), '.'))));
