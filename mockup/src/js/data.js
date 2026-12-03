// Catálogo estático del mockup. Todos los nombres de clientes y personas son ficticios.

const TEAMS = {
  cau:   { id: 'cau',   level: 1, name: 'CAU',                dept: 'Servicios Gestionados', agent: 'Laura Gil',    icon: 'headphones' },
  sgn2:  { id: 'sgn2',  level: 2, name: 'Soporte Avanzado',   dept: 'Servicios Gestionados', agent: 'Dani Pardo',   icon: 'monitor' },
  cloud: { id: 'cloud', level: 2, name: 'Cloud',              dept: 'Sistemas IT',           agent: 'Sergio Marín', icon: 'cloud' },
  redes: { id: 'redes', level: 2, name: 'Redes',              dept: 'Comunicaciones',        agent: 'Nuria Lasa',   icon: 'wifi' },
  seg:   { id: 'seg',   level: 3, name: 'Seguridad',          dept: 'Ciberseguridad',        agent: 'Marta Royo',   icon: 'shield' },
  arq:   { id: 'arq',   level: 3, name: 'Arquitectura Cloud', dept: 'Sistemas IT',           agent: 'Pablo Ibarra', icon: 'layers' },
};
const TEAM_ORDER = ['cau', 'sgn2', 'cloud', 'redes', 'seg', 'arq'];

const CLIENTS = {
  cierzo: { id: 'cierzo', name: 'Logística Cierzo',   contract: 'Premium 24×7', sla: '4 h', contact: 'Ana Beltrán', role: 'Responsable de IT',       services: ['m365', 'puesto', 'cloud', 'backup'] },
  aldaba: { id: 'aldaba', name: 'Clínicas Aldaba',    contract: 'Premium 24×7', sla: '4 h', contact: 'Jorge Vela',  role: 'Coordinador de sistemas', services: ['m365', 'puesto', 'red', 'backup'] },
  sotos:  { id: 'sotos',  name: 'Bodegas Tres Sotos', contract: 'Estándar 8×5', sla: '8 h', contact: 'Elena Ruiz',  role: 'Administración',          services: ['m365', 'red'] },
};
const ME = 'cierzo'; // el cliente que usa la app del móvil

const SERVICES = {
  m365:   { name: 'Microsoft 365',       icon: 'mail' },
  puesto: { name: 'Puesto de trabajo',   icon: 'monitor' },
  cloud:  { name: 'Cloud',               icon: 'cloud' },
  red:    { name: 'Red y VPN',           icon: 'wifi' },
  backup: { name: 'Copias de seguridad', icon: 'database' },
  otro:   { name: 'No lo sé',            icon: 'help' },
};

const TYPES = {
  acceso:      'Acceso y cuentas',
  rendimiento: 'Rendimiento',
  averia:      'Avería o caída',
  peticion:    'Petición',
  seguridad:   'Incidente de seguridad',
};

const CHANNELS = {
  app:      { name: 'App',      long: 'Formulario en la app', icon: 'smartphone', desc: 'Lo describes y lo sigues desde aquí' },
  chat:     { name: 'Chat',     long: 'Chat con el CAU',      icon: 'chat',       desc: 'Un técnico te responde en minutos' },
  telefono: { name: 'Llamada',  long: 'Llamada al CAU',       icon: 'phone',      desc: 'Hablas con el CAU ahora mismo' },
  video:    { name: 'Vídeo',    long: 'Videollamada',         icon: 'video',      desc: 'Enséñanos el problema con la cámara' },
  whatsapp: { name: 'WhatsApp', long: 'WhatsApp',             icon: 'wa',         desc: 'Seguimos el caso por WhatsApp' },
  email:    { name: 'Email',    long: 'Correo electrónico',   icon: 'mail',       desc: 'Te respondemos en el mismo hilo' },
};

// Reglas de escalado: proponen destino por tipo de incidencia, servicio o cliente.
// Se evalúan en orden; gana la primera que encaja. El técnico siempre puede corregir el destino.
const RULES = [
  { id: 'R1', dim: 'Tipo',     cond: 'Incidente de seguridad',                 when: { type: ['seguridad'] },                    from: [1, 2], to: 'seg',   why: 'Un posible incidente de seguridad va directo al nivel 3 de Ciberseguridad, sin pasos intermedios.' },
  { id: 'R2', dim: 'Cliente',  cond: 'Clínicas Aldaba',                        when: { client: ['aldaba'] },                     from: [1],    to: 'sgn2',  why: 'Cliente con técnico referente en Soporte Avanzado: sus casos escalan siempre a su equipo.' },
  { id: 'R3', dim: 'Servicio', cond: 'Cloud',                                  when: { service: ['cloud'] },                     from: [1],    to: 'cloud', why: 'Los casos del servicio cloud los atiende el equipo de Cloud del departamento de Sistemas IT.' },
  { id: 'R4', dim: 'Servicio', cond: 'Red y VPN',                              when: { service: ['red'] },                       from: [1],    to: 'redes', why: 'Conectividad, VPN y Wi-Fi corresponden al equipo de Redes de Comunicaciones.' },
  { id: 'R5', dim: 'Servicio', cond: 'Microsoft 365, puesto de trabajo o copias', when: { service: ['m365', 'puesto', 'backup'] }, from: [1],    to: 'sgn2',  why: 'Servicios propios de Servicios Gestionados: escala a su nivel 2.' },
  { id: 'R6', dim: 'Servicio', cond: 'Cloud (ya en nivel 2)',                  when: { service: ['cloud'] },                     from: [2],    to: 'arq',   why: 'Si Cloud nivel 2 no lo resuelve, sube a Arquitectura Cloud.' },
  { id: 'R7', dim: 'Defecto',  cond: 'Cualquier otro caso',                    when: {},                                         from: [1],    to: 'sgn2',  why: 'Sin regla específica: Soporte Avanzado de Servicios Gestionados.' },
];

// Base de conocimiento.
const KB = [
  { id: 'KB-0112', service: 'm365', solved: 214, title: 'Desbloquear la cuenta y restablecer una contraseña caducada de Microsoft 365',
    kw: ['contrasena', 'caducad', 'bloquead', 'correo', 'cuenta', 'iniciar sesion', 'outlook', 'entrar al correo'],
    summary: 'La contraseña caduca cada 90 días. El CAU puede desbloquear la cuenta y emitir una contraseña temporal.',
    steps: ['Verificar la identidad del usuario con la pregunta de seguridad del contrato.', 'En el centro de administración, desbloquear la cuenta y generar una contraseña temporal.', 'Pedir al usuario que inicie sesión y defina su nueva contraseña.', 'Comprobar que el correo sincroniza en el equipo y en el móvil.'] },
  { id: 'KB-0145', service: 'm365', solved: 96, title: 'Outlook pide las credenciales una y otra vez',
    kw: ['outlook', 'credenciales', 'pide la contrasena', 'correo'],
    summary: 'Suele deberse a credenciales antiguas guardadas en el equipo.',
    steps: ['Cerrar Outlook.', 'Borrar las credenciales guardadas de Office en el Administrador de credenciales.', 'Abrir Outlook e iniciar sesión de nuevo.'] },
  { id: 'KB-0203', service: 'puesto', solved: 58, title: 'Un portátil nuevo no recibe las aplicaciones corporativas',
    kw: ['portatil', 'aplicaciones', 'corporativ', 'intune', 'equipo nuevo', 'no se instalan', 'politicas'],
    summary: 'El equipo debe estar inscrito en la gestión de dispositivos para recibir aplicaciones y políticas.',
    steps: ['Comprobar que el usuario inició sesión con su cuenta corporativa.', 'Forzar la sincronización desde Configuración › Cuentas › Acceso al trabajo.', 'Reiniciar y esperar 15 minutos.', 'Si el equipo no aparece en la consola de gestión, escalar a Soporte Avanzado.'] },
  { id: 'KB-0231', service: 'cloud', solved: 73, title: 'Comprobaciones básicas cuando una máquina virtual va lenta',
    kw: ['lenta', 'lento', 'rendimiento', 'maquina virtual', 'vm', 'erp', 'tarda', 'se cuelga'],
    summary: 'Antes de escalar, descartar consumo puntual y procesos bloqueados.',
    steps: ['Revisar CPU, memoria y disco de la última hora en el panel de monitorización.', 'Comprobar si coincide con una copia de seguridad o tarea programada.', 'Reiniciar el servicio de la aplicación si el cliente lo autoriza.', 'Si el disco está saturado de forma sostenida, escalar a Cloud.'] },
  { id: 'KB-0240', service: 'cloud', solved: 41, title: 'No se puede conectar a un servidor del entorno cloud',
    kw: ['servidor', 'conectar', 'conexion', 'entrar', 'acceder', 'rdp', 'escritorio remoto', 'cloud'],
    summary: 'Descartar primero la VPN del usuario y el estado de la máquina.',
    steps: ['Confirmar que el usuario tiene la VPN conectada.', 'Comprobar en el portal que la máquina está encendida.', 'Probar el acceso con otro usuario autorizado.', 'Si falla para todos los usuarios, escalar a Cloud con la captura del error.'] },
  { id: 'KB-0302', service: 'red', solved: 132, title: 'La VPN no conecta desde casa',
    kw: ['vpn', 'desde casa', 'teletrabajo', 'remoto'],
    summary: 'La causa más habitual es un cliente VPN desactualizado o un segundo factor caducado.',
    steps: ['Actualizar el cliente VPN.', 'Volver a registrar el segundo factor de autenticación.', 'Probar con otra red (datos móviles).'] },
  { id: 'KB-0318', service: 'red', solved: 67, title: 'Wi-Fi corporativa lenta o inestable',
    kw: ['wifi', 'wi-fi', 'inalambric', 'se corta'],
    summary: 'Identificar si afecta a una zona o a toda la oficina.',
    steps: ['Preguntar cuántos usuarios y en qué zona.', 'Reiniciar el punto de acceso afectado desde el controlador.', 'Si afecta a toda la sede, escalar a Redes.'] },
  { id: 'KB-0407', service: 'backup', solved: 88, title: 'Restaurar un fichero desde la copia de seguridad',
    kw: ['restaurar', 'copia', 'backup', 'fichero borrado', 'recuperar'],
    summary: 'El CAU puede restaurar ficheros de los últimos 30 días.',
    steps: ['Pedir la ruta y la fecha aproximada.', 'Lanzar la restauración a una carpeta alternativa.', 'Confirmar con el usuario que el fichero es el correcto.'] },
  { id: 'KB-0520', service: 'otro', solved: 29, title: 'Qué hacer ante un inicio de sesión sospechoso',
    kw: ['sospechos', 'phishing', 'no he sido yo', 'alerta de seguridad', 'suplantacion'],
    summary: 'Ante la duda, tratarlo como incidente de seguridad.',
    steps: ['No pedir al usuario que cambie nada todavía.', 'Reclasificar el caso como «Incidente de seguridad».', 'Escalar: la regla R1 lo envía directo a Seguridad (nivel 3).'] },
];

// Contenido del registro que adjunta el cliente en el flujo D (IP de documentación, datos ficticios).
const LOG_SAMPLE = [
  '08:41:07  Inicio de sesión  svc-backup            IP 203.0.113.47   Correcto · sin segundo factor',
  '08:42:55  Cortafuegos       nsg-prod-erp          Regla «Permitir-RDP-Todos» creada por svc-backup',
  '08:44:10  Máquina virtual   vm-erp-01             Extensión «CustomScript» instalada',
  '08:47:32  Inicio de sesión  a.beltran             IP 198.51.100.9   Bloqueado · cuenta deshabilitada',
  '08:47:40  Inicio de sesión  m.lopez               IP 198.51.100.9   Bloqueado · cuenta deshabilitada',
];

const EV_SAMPLES = {
  shot:  { kind: 'shot',  name: 'captura-error.png',       size: '412 KB' },
  photo: { kind: 'photo', name: 'foto-equipo.jpg',         size: '1,8 MB' },
  log:   { kind: 'log',   name: 'registro-actividad.csv',  size: '38 KB' },
  chart: { kind: 'chart', name: 'grafica-rendimiento.png', size: '266 KB' },
};

// Los cuatro casos de ejemplo del reto (sección 03). `script` guarda los textos que usa
// el guion de demo y que también se proponen como sugerencia al actuar a mano.
const FLOW_SEEDS = {
  A: {
    channel: 'telefono', service: 'm365', blocking: true,
    title: 'No puedo entrar al correo: la contraseña ha caducado',
    desc: 'Desde esta mañana Outlook me dice que la contraseña ha caducado y no me deja entrar al correo ni en el portátil ni en el móvil.',
    evidence: [],
    script: {
      cau: { kb: 'KB-0112', msg: 'Te he desbloqueado la cuenta y te acabo de dictar una contraseña temporal. Entra y define la tuya.',
             solution: 'Cuenta desbloqueada y contraseña temporal emitida durante la llamada. La usuaria confirma que el correo sincroniza en portátil y móvil.' },
    },
  },
  B: {
    channel: 'app', service: 'puesto', blocking: false,
    title: 'El portátil nuevo no recibe las aplicaciones corporativas',
    desc: 'Hemos estrenado un portátil para una compañera de almacén. Inicia sesión bien, pero no se instalan las aplicaciones corporativas ni el antivirus.',
    evidence: ['shot'],
    script: {
      cau: { kb: 'KB-0203', reason: 'Sincronización forzada sin resultado (KB-0203). El equipo no aparece en la consola de gestión de dispositivos: hay que revisar su inscripción.' },
      sgn2: { note: 'El número de serie se registró en un perfil de despliegue antiguo. Lo reasigno al perfil «Almacén».',
              solution: 'Equipo reasignado al perfil de despliegue correcto y reinscrito. Aplicaciones y antivirus instalados; verificado con la usuaria.' },
    },
  },
  C: {
    channel: 'whatsapp', service: 'cloud', blocking: true,
    title: 'El servidor del ERP en cloud va muy lento',
    desc: 'El ERP tarda más de un minuto en abrir cada pantalla desde las 9:00. Afecta a toda la oficina. Os mando la gráfica que vemos en el panel.',
    evidence: ['chart'],
    script: {
      cau: { kb: 'KB-0231', reason: 'Comprobaciones básicas hechas (KB-0231): no coincide con copias ni tareas programadas y el disco lleva saturado más de una hora. Necesita revisión del equipo de Cloud.' },
      cloud: { note: 'Disco de datos al límite de operaciones por segundo tras el cierre de mes.',
               solution: 'Ampliado el rendimiento del disco de datos de la máquina del ERP y ajustada la alerta de saturación. Tiempos de respuesta normales, confirmado con el cliente.' },
    },
  },
  D: {
    channel: 'chat', service: 'cloud', blocking: true,
    title: 'No podemos acceder a dos servidores del entorno cloud',
    desc: 'Desde primera hora no podemos entrar a los servidores del ERP y de ficheros. Da error de conexión a todos los usuarios. Adjunto la captura y el registro de actividad que he exportado del portal.',
    evidence: ['shot', 'log'],
    script: {
      cau: { kb: 'KB-0240', reason: 'Falla para todos los usuarios con la VPN conectada y las máquinas encendidas (KB-0240 sin éxito). Visto en videollamada: el error aparece al autenticar. Necesita revisión del entorno cloud.' },
      cloud: { note: 'En el registro que ya adjuntó el cliente hay un inicio de sesión de svc-backup desde una IP desconocida y, justo después, una regla de cortafuegos nueva que abre el escritorio remoto. No es una avería de cloud.',
               reclass: 'seguridad',
               reason: 'No es una incidencia de plataforma: cuenta de servicio comprometida y cambios no autorizados en el cortafuegos. Posible intrusión en curso. Se adjunta análisis en notas.' },
      seg: { note: 'Confirmado acceso no autorizado con la cuenta svc-backup. Sin indicios de salida de datos.',
             solution: 'Cuenta de servicio comprometida: credenciales rotadas, sesiones revocadas y regla de cortafuegos eliminada. Cuentas de usuarios rehabilitadas con segundo factor obligatorio. Acceso a los servidores restablecido.' },
    },
  },
};
