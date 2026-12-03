// Datos de ejemplo: un histórico de casos cerrados de los cuatro flujos del reto (para que
// el panel tenga con qué calcular) y unos cuantos casos abiertos repartidos por las colas.
// Los cuatro casos de la demo NO están aquí: se crean en directo.
import { cfg, db } from './datos.js';
import { proponerDestino } from './inteligencia.js';
import { calcularPrioridad, calcularSla, mensajeEscalado } from './dominio.js';
import { camposItsm, herramientaDe } from './ticketing.js';
import { crearIncidente } from './simulador-itsm.js';

// Generador pseudoaleatorio con semilla fija: la demo arranca siempre igual.
function azar(semillaInicial) {
  let a = semillaInicial;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const agente = id => { const a = cfg.idx.agente.get(id); return { rol: 'agente', id: a.id, nombre: a.nombre, equipo: a.equipo }; };
const contactoActor = id => { const c = cfg.idx.contacto.get(id); return { rol: 'cliente', id: c.id, nombre: c.nombre, clienteId: c.clienteId }; };

// c: contacto · s: servicio · t: tipo · cau: técnico del CAU · kb: artículo aplicado en el CAU
// saltos: escalados sucesivos { a: equipo, quien: técnico que lo toma, motivo, correccion?, nota? }
const PLANTILLAS = {
  A: [
    { c: 'carlos', canal: 'telefono', asunto: 'Usuario bloqueado tras varios intentos', desc: 'No puedo entrar en el ordenador: dice que mi usuario está bloqueado.', s: 'cuentas', t: 'acceso', imp: 'usuario', urg: 'alta', cau: 'laura', kb: 'KB-102', sol: 'Usuario desbloqueado y contraseña temporal entregada por teléfono. El bloqueo venía del móvil, que seguía con la contraseña antigua.' },
    { c: 'ana', canal: 'email', asunto: 'Outlook pide la contraseña continuamente', desc: 'Desde que cambié la contraseña, Outlook me la pide cada dos minutos.', s: 'm365', t: 'averia', imp: 'usuario', urg: 'media', cau: 'pablo', kb: 'KB-104', sol: 'Eliminadas las credenciales guardadas en Windows. Outlook vuelve a sincronizar.' },
    { c: 'tomas', canal: 'whatsapp', asunto: 'La impresora de recepción no imprime', desc: 'La impresora de recepción aparece sin conexión y hay pacientes esperando los justificantes.', s: 'impresion', t: 'averia', imp: 'equipo', urg: 'media', cau: 'laura', kb: 'KB-105', sol: 'Cola de impresión bloqueada por un documento dañado: vaciada la cola y reiniciado el servicio.' },
    { c: 'hugo', canal: 'email', asunto: 'No me llega el código de verificación en el móvil nuevo', desc: 'He cambiado de móvil y no puedo aprobar el inicio de sesión.', s: 'cuentas', t: 'acceso', imp: 'usuario', urg: 'media', cau: 'pablo', kb: 'KB-106', sol: 'Identidad verificada y método de verificación restablecido. Aplicación configurada en el móvil nuevo.' },
    { c: 'jordi', canal: 'telefono', asunto: 'La VPN no conecta desde casa', desc: 'Estoy teletrabajando y la VPN se queda en «conectando».', s: 'red', t: 'acceso', imp: 'usuario', urg: 'alta', cau: 'laura', kb: 'KB-103', sol: 'La contraseña había caducado: cambiada y VPN conectada.' },
    { c: 'sara', canal: 'formulario', asunto: 'He borrado por error un Excel de nóminas', desc: 'Borré ayer un Excel de la carpeta de nóminas de OneDrive y lo necesito hoy.', s: 'm365', t: 'peticion', imp: 'usuario', urg: 'media', cau: 'pablo', kb: 'KB-109', sol: 'Archivo restaurado desde la papelera de reciclaje de OneDrive.' },
  ],
  B: [
    { c: 'ana', canal: 'formulario', asunto: 'La VPN está bien configurada y no conecta', desc: 'He configurado la VPN con los parámetros que me disteis y sigue sin conectar.', s: 'red', t: 'acceso', imp: 'usuario', urg: 'alta', cau: 'pablo', kb: 'KB-103',
      saltos: [{ a: 'sg-n2', quien: 'nuria', motivo: 'VPN configurada con los parámetros correctos y sigue sin conectar tras aplicar la guía.', nota: 'El certificado del equipo había caducado.' }],
      sol: 'Certificado del equipo renovado y perfil de VPN recreado. Conecta a la primera.' },
    { c: 'sara', canal: 'telefono', asunto: 'El portátil nuevo no arranca tras la actualización', desc: 'Después de actualizarse anoche, el portátil se queda en «Preparando reparación automática».', s: 'puesto', t: 'averia', imp: 'usuario', urg: 'alta', cau: 'laura', kb: null,
      saltos: [{ a: 'sg-n2', quien: 'samuel', motivo: 'Bucle de reparación automática: requiere intervención de Soporte N2.', nota: 'Actualización acumulativa incompatible con el controlador de almacenamiento.' }],
      sol: 'Revertida la actualización desde el entorno de recuperación y aplazada hasta el parche corregido.' },
    { c: 'tomas', canal: 'email', asunto: 'El buzón de citas no aparece en Outlook', desc: 'A la compañera nueva no le aparece el buzón compartido de citas.', s: 'm365', t: 'averia', imp: 'usuario', urg: 'media', cau: 'pablo', kb: 'KB-208',
      saltos: [{ a: 'sg-n2', quien: 'nuria', motivo: 'El permiso está concedido pero el buzón no se mapea: revisar en Exchange.', nota: 'Permiso heredado de un grupo: el automapeo no aplica.' }],
      sol: 'Permiso asignado directamente a la usuaria y buzón añadido a su perfil.' },
    { c: 'lucia', canal: 'formulario', asunto: 'La copia nocturna aparece con avisos', desc: 'El informe de la copia de anoche llega con avisos por segundo día.', s: 'backup', t: 'averia', imp: 'equipo', urg: 'baja', cau: 'laura', kb: 'KB-204',
      saltos: [{ a: 'sg-n2', quien: 'samuel', motivo: 'Avisos repetidos dos noches: revisar repositorio y retención.', nota: 'Repositorio principal al 96 % de ocupación.' }],
      sol: 'Ajustada la retención, movidos los puntos antiguos al segundo repositorio y relanzada la copia sin avisos.' },
  ],
  C: [
    { c: 'lucia', canal: 'telefono', asunto: 'No podemos abrir el ERP desde ninguna oficina', desc: 'El ERP da error de conexión con el servidor en todas las oficinas.', s: 'erp', t: 'averia', imp: 'empresa', urg: 'alta', cau: 'laura', kb: 'KB-206', notaCau: 'La máquina virtual del ERP aparece detenida en el portal de Azure.',
      saltos: [{ a: 'it-cloud', quien: 'marta', motivo: 'La máquina virtual del ERP está detenida en Azure: no es un fallo de la aplicación.', correccion: 'En este cliente el ERP está alojado en una máquina virtual de Azure: el fallo es de plataforma, no de la aplicación.', nota: 'Máquina detenida por un mantenimiento no planificado del host.' }],
      sol: 'Máquina virtual arrancada y ERP operativo. Configurada una alerta de disponibilidad.' },
    { c: 'ana', canal: 'email', asunto: 'Alerta del SOC: inicio de sesión desde una ubicación inusual', desc: 'Me ha llegado una alerta del SOC por un inicio de sesión en mi cuenta desde otra ciudad.', s: 'seguridad', t: 'seguridad', imp: 'usuario', urg: 'media', cau: 'pablo', kb: 'KB-111',
      saltos: [{ a: 'sec-soc', quien: 'irene', motivo: 'Alerta del SOC sobre la cuenta de la usuaria: hay que validar el inicio de sesión.', nota: 'El inicio de sesión coincide con un viaje de la usuaria.' }],
      sol: 'Confirmado con la usuaria que estaba de viaje. Alerta cerrada como falso positivo.' },
    { c: 'hugo', canal: 'whatsapp', asunto: 'La máquina virtual de pruebas no responde', desc: 'No podemos entrar por escritorio remoto a la máquina virtual de pruebas de Azure.', s: 'cloud', t: 'averia', imp: 'equipo', urg: 'media', cau: 'pablo', kb: 'KB-202',
      saltos: [{ a: 'it-cloud', quien: 'marta', motivo: 'La máquina aparece desasignada y el CAU no tiene permisos sobre la suscripción.', nota: 'Apagado automático programado a una hora incorrecta.' }],
      sol: 'Corregido el horario de apagado automático y arrancada la máquina.' },
    { c: 'jordi', canal: 'telefono', asunto: 'El ERP no deja emitir albaranes', desc: 'Al emitir un albarán, el ERP dice que la serie está bloqueada.', s: 'erp', t: 'averia', imp: 'equipo', urg: 'alta', cau: 'laura', kb: 'KB-206',
      saltos: [{ a: 'apps-erp', quien: 'raul', motivo: 'El servidor responde: el bloqueo es de la aplicación.', nota: 'Proceso de cierre mensual interrumpido que dejó la serie bloqueada.' }],
      sol: 'Serie de albaranes desbloqueada y cierre mensual reprogramado fuera de horario.' },
    { c: 'jordi', canal: 'formulario', asunto: 'Cortes de red en la oficina de tráfico', desc: 'La red se cae varias veces por hora en la oficina de tráfico. Afecta a seis puestos.', s: 'red', t: 'lentitud', imp: 'equipo', urg: 'alta', cau: 'pablo', kb: 'KB-107',
      saltos: [{ a: 'red-n2', quien: 'andres', motivo: 'Cortes en toda la planta tras descartar los equipos: hay que revisar switch y cortafuegos.', nota: 'Errores CRC en el puerto troncal del switch de planta.' }],
      sol: 'Latiguillo del puerto troncal dañado: sustituido y fijada la velocidad del puerto. Sin cortes en 24 h.' },
    { c: 'sara', canal: 'email', asunto: 'Correo que pide confirmar los datos del banco', desc: 'Hemos recibido un correo sospechoso que parece del banco y pide confirmar los datos de la cuenta.', s: 'seguridad', t: 'seguridad', imp: 'equipo', urg: 'media', cau: 'pablo', kb: 'KB-110',
      saltos: [{ a: 'sec-soc', quien: 'irene', motivo: 'Posible campaña de suplantación dirigida a varios empleados.', nota: 'Mismo remitente en cuatro buzones. Nadie introdujo credenciales.' }],
      sol: 'Remitente y dominio bloqueados, y correos retirados de los cuatro buzones.' },
    { c: 'hugo', canal: 'email', asunto: 'El servidor de ficheros se ha quedado sin espacio', desc: 'No podemos guardar nada en la unidad de red: dice que el servidor no tiene espacio.', s: 'servidores', t: 'averia', imp: 'empresa', urg: 'media', cau: 'laura', kb: null,
      saltos: [{ a: 'it-infra', quien: 'javier', motivo: 'Volumen de datos al 100 %: requiere ampliación por Sistemas IT.', nota: 'Instantáneas antiguas ocupando el 40 % del volumen.' }],
      sol: 'Volumen ampliado y limpieza automática de instantáneas antiguas activada.' },
  ],
  D: [
    { c: 'lucia', canal: 'formulario', asunto: 'La factura de Azure se ha duplicado este mes', desc: 'El coste de la suscripción de Azure se ha duplicado este mes y no hemos cambiado nada.', s: 'cloud', t: 'averia', imp: 'empresa', urg: 'baja', cau: 'pablo', kb: null,
      saltos: [
        { a: 'it-cloud', quien: 'marta', motivo: 'Consumo anómalo en la suscripción: requiere revisión de plataforma.', nota: 'El sobrecoste es tráfico de salida entre regiones.' },
        { a: 'it-arq', quien: 'elena', motivo: 'El sobrecoste viene del diseño de la replicación entre regiones: hay que rediseñarla.', nota: 'Replicación geográfica completa de datos que no la necesitan.' },
      ],
      sol: 'Replicación redimensionada a los datos críticos y presupuesto con alertas activado. Coste de vuelta al nivel habitual.' },
    { c: 'ana', canal: 'email', asunto: 'Avisos de inicio de sesión desde otro país', desc: 'Me llegan avisos de inicio de sesión desde otro país en mi cuenta de correo. Es sospechoso.', s: 'cuentas', t: 'seguridad', imp: 'usuario', urg: 'alta', cau: 'laura', kb: 'KB-110',
      saltos: [
        { a: 'sec-soc', quien: 'irene', motivo: 'Inicios de sesión imposibles por ubicación en la cuenta de la usuaria.', nota: 'Sesión activa desde una IP desconocida y regla de reenvío creada ayer.' },
        { a: 'sec-ir', quien: 'dani', motivo: 'Cuenta comprometida con reglas de reenvío creadas por el atacante: requiere análisis forense.', nota: 'Acceso inicial por suplantación hace tres días.' },
      ],
      sol: 'Sesiones revocadas, regla de reenvío eliminada y credenciales y verificación en dos pasos restablecidas. Sin acceso a datos de facturación.' },
    { c: 'tomas', canal: 'telefono', asunto: 'La conexión entre clínicas se cae varias veces al día', desc: 'La conexión entre la clínica central y las otras dos sedes se corta varias veces al día.', s: 'red', t: 'lentitud', imp: 'empresa', urg: 'media', cau: 'pablo', kb: 'KB-107',
      saltos: [
        { a: 'red-n2', quien: 'andres', motivo: 'Cortes del túnel entre sedes: revisar cortafuegos.', nota: 'El túnel renegocia cada pocas horas sin causa en el operador.' },
        { a: 'ext-fab', quien: 'oscar', motivo: 'Comportamiento compatible con un fallo conocido del firmware: se abre caso con el fabricante.', nota: 'El fabricante confirma el fallo en la versión instalada.' },
      ],
      sol: 'El fabricante publicó el parche: firmware del cortafuegos central actualizado en ventana nocturna. Túnel estable desde entonces.' },
    { c: 'sara', canal: 'formulario', asunto: 'El portátil se reinicia solo varias veces al día', desc: 'El portátil se reinicia solo dos o tres veces al día, sin avisar.', s: 'puesto', t: 'averia', imp: 'usuario', urg: 'alta', cau: 'laura', kb: 'KB-108',
      saltos: [
        { a: 'sg-n2', quien: 'samuel', motivo: 'Reinicios sin patrón tras descartar actualizaciones y temperatura.', nota: 'Volcados de memoria con errores distintos en cada reinicio.' },
        { a: 'sg-n3', quien: 'victor', motivo: 'Los volcados apuntan a un fallo de hardware intermitente: requiere diagnóstico avanzado.', nota: 'Prueba de memoria con errores en el segundo módulo.' },
      ],
      sol: 'Módulo de memoria defectuoso sustituido en garantía. Sin reinicios desde entonces.' },
  ],
};

// 20 casos por vuelta: 9 A, 4 B, 5 C y 2 D. Dos vueltas = 40 casos históricos.
const SECUENCIA = 'AABACAABCDACABACABCD'.split('');
const DURACION_MAX_MIN = { A: 40, B: 420, C: 520, D: 1100 };

const ABIERTOS = [
  { haceMin: 9, final: 'abierto', c: 'ana', canal: 'email', asunto: 'No me llegan correos desde esta mañana', desc: 'Desde las nueve no recibo ningún correo, y a mis compañeras de administración les pasa lo mismo.', s: 'm365', t: 'averia', imp: 'equipo', urg: 'media', cau: 'laura', kb: null },
  { haceMin: 38, final: 'abierto', c: 'sara', canal: 'email', asunto: 'Necesitamos diez licencias más de Microsoft 365', desc: 'Necesitamos diez licencias más de Microsoft 365 para las incorporaciones de enero. ¿Qué coste tendría?', s: 'm365', t: 'peticion', imp: 'usuario', urg: 'baja', cau: 'pablo', kb: null,
    saltos: [{ a: 'com-n2', quien: 'beatriz', motivo: 'Petición de licencias: necesita presupuesto de Comercial.' }] },
  { haceMin: 52, final: 'en_curso', c: 'sara', canal: 'formulario', asunto: 'Alta de una nueva compañera para el lunes', desc: 'El lunes se incorpora una asesora nueva. Hay que crear su cuenta y su correo, y preparar un portátil.', s: 'cuentas', t: 'peticion', imp: 'usuario', urg: 'baja', cau: 'pablo', kb: null },
  { haceMin: 70, final: 'en_curso', c: 'ana', canal: 'whatsapp', asunto: 'Correo que pide actualizar la cuenta del banco', desc: 'Nos ha llegado un correo sospechoso de un proveedor pidiendo cambiar el número de cuenta para los pagos.', s: 'seguridad', t: 'seguridad', imp: 'equipo', urg: 'media', cau: 'laura', kb: 'KB-110',
    saltos: [{ a: 'sec-soc', quien: 'irene', motivo: 'Posible fraude del proveedor suplantado: revisar cabeceras y buzones afectados.', nota: 'El dominio del remitente difiere en una letra del real.' }] },
  { haceMin: 125, final: 'abierto', c: 'hugo', canal: 'email', asunto: 'La copia de anoche ha terminado con errores', desc: 'El informe de la copia de seguridad de anoche indica que ha fallado el trabajo del servidor de ficheros.', s: 'backup', t: 'averia', imp: 'equipo', urg: 'media', cau: 'pablo', kb: 'KB-204',
    saltos: [{ a: 'sg-n2', quien: 'nuria', motivo: 'Trabajo de copia fallido: revisar el repositorio y relanzar.' }] },
  { haceMin: 190, final: 'en_curso', c: 'tomas', canal: 'telefono', asunto: 'La pantalla del portátil de recepción parpadea', desc: 'La pantalla del portátil de recepción parpadea desde ayer y a ratos se queda en negro.', s: 'puesto', t: 'averia', imp: 'usuario', urg: 'media', cau: 'laura', kb: null,
    saltos: [{ a: 'sg-n2', quien: 'samuel', motivo: 'Posible avería del panel: valorar sustitución en garantía.', nota: 'Con monitor externo no parpadea: el fallo es del panel.' }] },
  { haceMin: 240, final: 'abierto', c: 'hugo', canal: 'formulario', asunto: 'La web de pedidos tarda mucho en cargar', desc: 'La web de pedidos para distribuidores, alojada en Azure, tarda más de veinte segundos en cargar.', s: 'cloud', t: 'lentitud', imp: 'equipo', urg: 'media', cau: 'pablo', kb: 'KB-201',
    saltos: [{ a: 'it-cloud', quien: 'marta', motivo: 'Base de datos al límite de su nivel de servicio: requiere revisión de Cloud.' }] },
];

function generar(p, creadoMs, final, rnd) {
  const contacto = cfg.idx.contacto.get(p.c);
  const cliente = cfg.idx.cliente.get(contacto.clienteId);
  const prioridad = calcularPrioridad(p.imp, p.urg, p.t, cliente.contrato);
  let reloj = creadoMs;
  const creado = new Date(reloj).toISOString();
  const avanza = (min, max) => { reloj += Math.round((min + rnd() * (max - min)) * 60000); return new Date(reloj).toISOString(); };
  const t = {
    id: 'CAS-' + (++db.seq.ticket), externo: null,
    clienteId: cliente.id, contactoId: contacto.id, canal: p.canal,
    asunto: p.asunto, descripcion: p.desc, servicio: p.s, tipo: p.t, impacto: p.imp, urgencia: p.urg, prioridad,
    clasificacionAuto: { servicio: false, tipo: false },
    estado: 'abierto', equipo: 'cau', nivel: 1, tecnico: null,
    creado, actualizado: creado, resueltoEn: null, cerradoEn: null,
    sla: calcularSla(creado, prioridad, cliente.contrato),
    ruta: [{ equipo: 'cau', nivel: 1, desde: creado, hasta: null, motivo: '', por: null }],
    eventos: [], evidencias: [], kb: { cliente: [], revisiones: [] },
    resolucion: null, valoracion: null, video: null,
  };
  const ev = (tipo, actor, cuando, extra = {}) => {
    t.eventos.push({ id: 'ev' + (++db.seq.evento), cuando, tipo, actor, publico: !!extra.publico, texto: extra.texto || '', datos: extra.datos || null });
    t.actualizado = cuando;
  };
  const cau = agente(p.cau);
  const porTelefono = p.canal === 'telefono';
  ev('creado', porTelefono ? cau : contactoActor(p.c), creado, { publico: true, texto: p.desc, datos: { canal: p.canal, enNombreDe: porTelefono ? contacto.nombre : null, devolverLlamada: false } });
  const saltos = p.saltos || [];
  if (final === 'abierto' && !saltos.length) return t;

  let cuando = porTelefono ? creado : avanza(2, 10);
  t.tecnico = cau.id; t.estado = 'en_curso'; t.sla.primeraRespuesta = cuando;
  if (!porTelefono) ev('tomado', cau, cuando, { publico: true });
  if (p.kb && saltos.length) {
    cuando = avanza(3, 8);
    t.kb.revisiones.push({ articuloId: p.kb, veredicto: 'aplicado', por: cau.id, equipo: 'cau', cuando });
    ev('kb_revision', cau, cuando, { datos: { articuloId: p.kb, titulo: cfg.idx.kb.get(p.kb).titulo, veredicto: 'aplicado' } });
  }
  if (p.notaCau) ev('nota', cau, avanza(2, 6), { texto: p.notaCau });

  let actual = cau;
  for (let i = 0; i < saltos.length; i++) {
    const s = saltos[i];
    const destino = cfg.idx.equipo.get(s.a);
    cuando = avanza(i === 0 ? 5 : 40, i === 0 ? 20 : 200);
    const texto = [p.asunto, p.desc, p.notaCau || '', ...saltos.slice(0, i).map(x => x.nota || '')].join('. ');
    const { principal } = proponerDestino({
      nivel: t.nivel, equipo: t.equipo, servicio: t.servicio, tipo: t.tipo, prioridad, cliente: cliente.id, contrato: cliente.contrato, texto,
      probados: t.kb.revisiones.map(r => r.articuloId),
    });
    const corregida = !!principal && principal.destino !== destino.id;
    const de = { equipo: t.equipo, nivel: t.nivel };
    t.ruta[t.ruta.length - 1].hasta = cuando;
    t.ruta.push({ equipo: destino.id, nivel: destino.nivel, desde: cuando, hasta: null, motivo: s.motivo, por: actual.id });
    t.equipo = destino.id; t.nivel = destino.nivel; t.tecnico = null; t.estado = 'abierto';
    ev('escalado', actual, cuando, {
      publico: true, texto: s.motivo,
      datos: {
        de, a: { equipo: destino.id, nivel: destino.nivel },
        regla: principal ? { id: principal.reglaId, nombre: principal.nombre, destino: principal.destino, motivos: principal.motivos } : null,
        corregida, motivoCorreccion: corregida ? (s.correccion || 'Criterio del técnico.') : '', devolucion: false,
        clasificacion: { servicio: t.servicio, tipo: t.tipo },
        resumen: `Síntoma: ${p.desc}` + (t.kb.revisiones.length ? `\nYa probado: ${t.kb.revisiones.map(r => r.articuloId).join(', ')}` : ''),
        kb: t.kb.revisiones.map(r => ({ articuloId: r.articuloId, veredicto: r.veredicto })),
        evidencias: 0, mensajeCliente: mensajeEscalado(destino),
      },
    });
    if (final === 'abierto' && i === saltos.length - 1) return t;
    actual = agente(s.quien);
    cuando = avanza(8, 45);
    t.tecnico = actual.id; t.estado = 'en_curso';
    ev('tomado', actual, cuando, { publico: true, datos: cliente.tecnicoDedicado === actual.id ? { dedicado: true } : null });
    if (s.nota) ev('nota', actual, avanza(15, 90), { texto: s.nota });
  }
  if (final === 'en_curso') return t;

  cuando = saltos.length ? avanza(20, 120) : avanza(4, 18);
  const conKb = !saltos.length && p.kb ? p.kb : null;
  t.estado = 'resuelto'; t.resueltoEn = cuando;
  t.ruta[t.ruta.length - 1].hasta = cuando;
  t.resolucion = { por: actual.id, equipo: t.equipo, nivel: t.nivel, solucion: p.sol, codigo: conKb ? 'kb' : 'configuracion', articuloId: conKb, cuando };
  ev('resuelto', actual, cuando, { publico: true, texto: p.sol, datos: { solucion: p.sol, codigo: t.resolucion.codigo, articuloId: conKb, articuloTitulo: conKb ? cfg.idx.kb.get(conKb).titulo : null } });
  if (final === 'resuelto') return t;

  cuando = avanza(5, 90);
  const r = rnd();
  const puntuacion = r < 0.62 ? 5 : r < 0.9 ? 4 : 3;
  t.estado = 'cerrado'; t.cerradoEn = cuando;
  t.valoracion = { puntuacion, comentario: '', cuando };
  ev('cerrado', contactoActor(p.c), cuando, { publico: true, datos: { puntuacion } });
  return t;
}

/** Deja el caso también en la herramienta de ticketing de su cliente, como si se hubiera sincronizado en su día. */
function reflejarEnItsm(t) {
  const H = herramientaDe(t);
  const i = crearIncidente(H.id, camposItsm(t, H), t.creado);
  i.updated_at = t.actualizado;
  for (const e of t.eventos) {
    if (e.tipo === 'escalado') i.activity.push({ at: e.cuando, type: 'work_note', author: e.actor.nombre, text: `Escalado a ${cfg.idx.equipo.get(e.datos.a.equipo).nombre}. Motivo: ${e.texto}` });
    if (e.tipo === 'nota') i.activity.push({ at: e.cuando, type: 'work_note', author: e.actor.nombre, text: e.texto });
    if (e.tipo === 'resuelto') i.activity.push({ at: e.cuando, type: 'comment', author: e.actor.nombre, text: e.texto });
  }
  t.externo = { herramienta: H.id, nombreHerramienta: H.nombre, id: i.number, url: `/ticketing/#${H.id}/${i.number}`, creado: t.creado };
}

/** Rellena `db` con los datos iniciales. */
export function semilla() {
  Object.assign(db, {
    seq: { ticket: 1000, evento: 0, trabajo: 0 },
    tickets: [],
    reglas: structuredClone(cfg.reglasBase),
    autoservicio: [],
    kbVotos: {},
    integracion: { caida: false, cola: [], registro: [] },
    itsm: { seq: {}, incidentes: [] },
  });
  const rnd = azar(20261203);
  const ahora = Date.now();
  const cursor = { A: 0, B: 0, C: 0, D: 0 };
  const plan = [];
  const total = SECUENCIA.length * 2;
  for (let i = 0; i < total; i++) {
    const f = SECUENCIA[i % SECUENCIA.length];
    const lista = PLANTILLAS[f];
    plan.push({ p: lista[cursor[f]++ % lista.length], creadoMs: ahora - Math.round((i * 5.3 + 1.5 + rnd() * 2) * 3600000) - DURACION_MAX_MIN[f] * 60000 });
  }
  for (const a of ABIERTOS) plan.push({ p: a, creadoMs: ahora - a.haceMin * 60000, final: a.final });
  plan.sort((x, y) => x.creadoMs - y.creadoMs); // del más antiguo al más reciente: así los números de caso crecen con el tiempo
  for (const x of plan) {
    const t = generar(x.p, x.creadoMs, x.final || 'cerrado', rnd);
    reflejarEnItsm(t);
    db.tickets.unshift(t);
  }
  // Casos que no llegaron a abrirse porque un artículo de ayuda lo resolvió antes.
  const evitados = ['KB-101', 'KB-105', 'KB-101', 'KB-103', 'KB-108', 'KB-101', 'KB-105', 'KB-107', 'KB-101', 'KB-103', 'KB-105', 'KB-101', 'KB-108', 'KB-109', 'KB-103', 'KB-101', 'KB-105'];
  const contactos = [...cfg.idx.contacto.keys()];
  evitados.forEach((articuloId, i) => {
    db.autoservicio.push({ cuando: new Date(ahora - Math.round((i * 11 + 3) * 3600000)).toISOString(), contactoId: contactos[i % contactos.length], articuloId, texto: '' });
  });
}
