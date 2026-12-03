// Guiones de los cuatro flujos del reto.
//
// Este fichero lo usan DOS programas: la demo guiada del navegador (/demo/) y las pruebas
// automáticas (npm test). Cada paso llama a la misma API que usan la app del cliente y la
// consola del técnico, así que lo que se enseña en la demo es exactamente lo que se prueba.

export const cliente = id => ({ rol: 'cliente', id });
export const agente = id => ({ rol: 'agente', id });

/** Cliente HTTP mínimo. `base` vacío en el navegador; URL del servidor en las pruebas. */
export function crearApi(base = '') {
  async function pedir(ident, metodo, ruta, cuerpo) {
    const cab = {};
    if (ident) { cab['X-IA-Rol'] = ident.rol; cab['X-IA-Id'] = ident.id; }
    if (cuerpo !== undefined) cab['Content-Type'] = 'application/json';
    const r = await fetch(base + ruta, { method: metodo, headers: cab, body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined });
    let datos = null;
    try { datos = await r.json(); } catch { /* sin cuerpo */ }
    if (!r.ok) {
      const e = new Error((datos && datos.error) || `Error ${r.status} en ${ruta}`);
      e.status = r.status;
      e.datos = datos;
      throw e;
    }
    return datos;
  }
  /** Sube como evidencia uno de los archivos de ejemplo de /demo-assets/. */
  async function subir(ident, ticketId, rutaActivo, { nombre, nota = '', publico = false } = {}) {
    const a = await fetch(base + rutaActivo);
    if (!a.ok) throw new Error('No se pudo leer ' + rutaActivo);
    const q = new URLSearchParams();
    if (nota) q.set('nota', nota);
    if (publico) q.set('publico', '1');
    const r = await fetch(`${base}/api/tickets/${ticketId}/evidencias?${q}`, {
      method: 'POST',
      headers: {
        'X-IA-Rol': ident.rol, 'X-IA-Id': ident.id,
        'Content-Type': (a.headers.get('content-type') || 'application/octet-stream').split(';')[0],
        'X-IA-Nombre': encodeURIComponent(nombre || rutaActivo.split('/').pop()),
      },
      body: await a.arrayBuffer(),
    });
    const datos = await r.json();
    if (!r.ok) throw new Error(datos.error || 'No se pudo adjuntar');
    return datos;
  }
  return { pedir, subir };
}

const T = id => `/api/tickets/${id}`;

/**
 * Cada paso: { quien, titulo, detalle, demuestra[], ver{contacto, agente}, hacer(x) }
 *   x.api   → crearApi()
 *   x.m     → memoria del flujo (m.ticketId)
 *   x.ui    → solo en el navegador: controla la videollamada de las dos pantallas
 * `soloNavegador: true` marca los pasos que necesitan cámara y dos pantallas reales.
 */
export const FLUJOS = [
  {
    id: 'A',
    titulo: 'Resuelto en el CAU',
    recorrido: ['Cliente', 'CAU · nivel 1', 'Resuelto'],
    canal: 'Teléfono',
    contacto: 'carlos',
    resumen: 'Carlos llama porque su usuario está bloqueado. El CAU lo resuelve en la misma llamada con la base de conocimiento.',
    pasos: [
      {
        quien: 'CAU', titulo: 'Carlos llama y Laura registra el caso',
        detalle: 'El cliente no ha tocado la app: llama por teléfono. Laura abre el caso en su nombre mientras hablan, y a Carlos le aparece al momento en su móvil.',
        demuestra: ['Varios canales', 'El cliente ve su caso'],
        ver: { contacto: 'carlos', agente: 'laura' },
        async hacer({ api, m }) {
          const t = await api.pedir(agente('laura'), 'POST', '/api/tickets', {
            canal: 'telefono', contactoId: 'carlos',
            descripcion: 'No puedo entrar en el ordenador: me dice que mi usuario está bloqueado.',
            servicio: 'cuentas', tipo: 'acceso', impacto: 'usuario', urgencia: 'alta',
          });
          m.ticketId = t.id;
          return `Caso ${t.id} abierto por teléfono`;
        },
      },
      {
        quien: 'CAU', titulo: 'La base de conocimiento propone la solución',
        detalle: 'La consola sugiere el artículo KB-102, «Desbloquear un usuario bloqueado». Laura sigue sus pasos y deja constancia.',
        demuestra: ['Base de conocimiento'],
        ver: { contacto: 'carlos', agente: 'laura' },
        async hacer({ api, m }) {
          const p = await api.pedir(agente('laura'), 'GET', T(m.ticketId) + '/propuesta');
          m.kbSugerida = p.kb.map(k => k.id);
          await api.pedir(agente('laura'), 'POST', T(m.ticketId) + '/notas', {
            texto: 'Identidad verificada con dos datos del contrato. Bloqueo por cinco intentos fallidos desde el móvil, que seguía con la contraseña antigua.',
          });
          return 'Sugeridos: ' + m.kbSugerida.join(', ');
        },
      },
      {
        quien: 'CAU', titulo: 'Laura lo resuelve durante la llamada',
        detalle: 'Cierra el caso vinculándolo al artículo que lo resolvió. No hace falta escalar.',
        demuestra: ['Flujo A completo'],
        ver: { contacto: 'carlos', agente: 'laura' },
        async hacer({ api, m }) {
          await api.pedir(agente('laura'), 'POST', T(m.ticketId) + '/resolver', {
            solucion: 'Usuario desbloqueado y contraseña temporal entregada por teléfono. Actualizada la contraseña en el móvil, que era el origen de los bloqueos.',
            codigo: 'kb', articuloId: 'KB-102',
          });
          return 'Resuelto en nivel 1';
        },
      },
      {
        quien: 'Cliente', titulo: 'Carlos lo confirma desde su app',
        detalle: 'El cliente ve la solución, confirma que funciona y valora la atención.',
        demuestra: ['El cliente ve su caso'],
        ver: { contacto: 'carlos', agente: 'laura' },
        async hacer({ api, m }) {
          await api.pedir(cliente('carlos'), 'POST', T(m.ticketId) + '/confirmar', { puntuacion: 5, comentario: 'Resuelto en la misma llamada.' });
          return 'Cerrado · 5 de 5';
        },
      },
    ],
  },
  {
    id: 'B',
    titulo: 'Escalado dentro de Servicios Gestionados',
    recorrido: ['Cliente', 'CAU · nivel 1', 'Soporte N2 · Servicios Gestionados', 'Resuelto'],
    canal: 'Formulario de la app',
    contacto: 'jordi',
    resumen: 'La VPN está bien configurada y no conecta. El CAU lo comprueba y las reglas, por las pruebas ya hechas, lo llevan a Soporte N2, que lo ve por vídeo.',
    pasos: [
      {
        quien: 'Cliente', titulo: 'Jordi abre un caso en la app y adjunta una captura',
        detalle: 'Antes de enviarlo, la app le propuso el artículo «La VPN no conecta». No lo resolvió, así que abre el caso con la captura del error.',
        demuestra: ['Adjuntar evidencias', 'Base de conocimiento'],
        ver: { contacto: 'jordi', agente: 'pablo' },
        async hacer({ api, m }) {
          const t = await api.pedir(cliente('jordi'), 'POST', '/api/tickets', {
            canal: 'formulario',
            descripcion: 'He configurado la VPN en el portátil nuevo con los parámetros que me pasasteis y no conecta. Se queda en «Conectando» y al rato da error.',
            servicio: 'red', tipo: 'acceso', impacto: 'usuario', urgencia: 'alta',
            kbVistos: [{ id: 'KB-103' }],
          });
          m.ticketId = t.id;
          await api.subir(cliente('jordi'), t.id, '/demo-assets/captura-vpn-error.svg', { nota: 'Error al conectar la VPN' });
          return `Caso ${t.id} con una captura adjunta`;
        },
      },
      {
        quien: 'CAU', titulo: 'Pablo, del CAU, repasa la configuración con las guías',
        detalle: 'Contesta al cliente, aplica los dos artículos sugeridos y anota qué ha comprobado. Las pruebas realizadas quedan registradas para quien venga después.',
        demuestra: ['Base de conocimiento', 'Historial único'],
        ver: { contacto: 'jordi', agente: 'pablo' },
        async hacer({ api, m }) {
          const yo = agente('pablo');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/tomar', {});
          await api.pedir(yo, 'POST', T(m.ticketId) + '/mensajes', { texto: 'Hola, Jordi. Soy Pablo, del CAU. Tengo tu captura: repaso contigo la configuración.' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/kb', { articuloId: 'KB-103', veredicto: 'aplicado' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/kb', { articuloId: 'KB-210', veredicto: 'aplicado' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/notas', {
            texto: 'Parámetros de la VPN repasados con el usuario: servidor, tipo y credenciales correctos. Con los datos del móvil tampoco conecta. Sigue dando el error 809.',
          });
          return 'KB-103 y KB-210 aplicados: la configuración es correcta';
        },
      },
      {
        quien: 'CAU', titulo: 'Las reglas proponen Soporte N2 por las pruebas ya hechas',
        detalle: 'Por servicio, un caso de red iría a Redes y Comunicaciones. Pero como la guía de la VPN ya se ha aplicado sin éxito, la regla por pruebas realizadas propone Soporte N2, de Servicios Gestionados. Pablo la acepta y escribe el motivo.',
        demuestra: ['Reglas de escalado', 'Motivo de cada salto'],
        ver: { contacto: 'jordi', agente: 'pablo' },
        async hacer({ api, m }) {
          const p = await api.pedir(agente('pablo'), 'GET', T(m.ticketId) + '/propuesta');
          m.propuesta = p.regla;
          await api.pedir(agente('pablo'), 'POST', T(m.ticketId) + '/escalar', {
            destino: 'sg-n2', kbNingunoAplica: true,
            motivo: 'VPN configurada con los parámetros correctos y sigue sin conectar tras aplicar las guías: error 809.',
          });
          return `${p.regla.reglaId} → ${p.regla.destinoEtiqueta}`;
        },
      },
      {
        quien: 'Nivel 2', titulo: 'Nuria, de Soporte N2, recibe el caso completo',
        detalle: 'Ve la captura del cliente, lo que comprobó el CAU y el motivo del escalado. Jordi ve en su app que ahora lo lleva Soporte N2.',
        demuestra: ['Historial único', 'El cliente ve su caso'],
        ver: { contacto: 'jordi', agente: 'nuria' },
        async hacer({ api, m }) {
          const yo = agente('nuria');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/tomar', {});
          await api.pedir(yo, 'POST', T(m.ticketId) + '/mensajes', {
            texto: 'Hola, Jordi. Soy Nuria, de Soporte N2. He visto tu captura y lo que ya comprobó el CAU. Si estás en la oficina, ¿te llamo por vídeo y me enseñas el router?',
          });
          return 'Caso en manos de Soporte N2';
        },
      },
      {
        quien: 'Nivel 2', titulo: 'Videoasistencia: Nuria ve el router de la oficina',
        detalle: 'Nuria llama por vídeo desde la consola y Jordi acepta en el móvil. Vídeo en los dos sentidos, de navegador a navegador: es el uso que más pidió el equipo, ver un equipo físico con la cámara del móvil.',
        demuestra: ['Vídeo bidireccional'],
        ver: { contacto: 'jordi', agente: 'nuria' },
        soloNavegador: true,
        async hacer({ ui }) {
          await ui.videoLlamar();
          return 'Videollamada en curso';
        },
      },
      {
        quien: 'Nivel 2', titulo: 'Guarda un fotograma como evidencia y cuelga',
        detalle: 'Lo que Nuria ve en la llamada queda adjunto al caso con un clic.',
        demuestra: ['Vídeo bidireccional', 'Adjuntar evidencias'],
        ver: { contacto: 'jordi', agente: 'nuria' },
        soloNavegador: true,
        async hacer({ ui }) {
          await ui.videoCapturarYColgar();
          return 'Fotograma guardado en el caso';
        },
      },
      {
        quien: 'Nivel 2', titulo: 'Nuria lo resuelve',
        detalle: 'El caso se cierra en el nivel 2 del propio departamento.',
        demuestra: ['Flujo B completo'],
        ver: { contacto: 'jordi', agente: 'nuria' },
        async hacer({ api, m }) {
          const yo = agente('nuria');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/notas', { texto: 'El router de la oficina es nuevo: el operador lo cambió hace unos días y no deja pasar el tráfico de la VPN.' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/resolver', {
            solucion: 'El operador había cambiado el router de la oficina y el nuevo bloqueaba el tráfico de la VPN. Activado el paso de VPN en el router y comprobada la conexión con el usuario.',
            codigo: 'configuracion', articuloId: 'KB-210',
          });
          return 'Resuelto en nivel 2 de Servicios Gestionados';
        },
      },
      {
        quien: 'Cliente', titulo: 'Jordi confirma y valora',
        detalle: 'Un único ticket de principio a fin.',
        demuestra: ['El cliente ve su caso'],
        ver: { contacto: 'jordi', agente: 'nuria' },
        async hacer({ api, m }) {
          await api.pedir(cliente('jordi'), 'POST', T(m.ticketId) + '/confirmar', { puntuacion: 5, comentario: 'Lo vieron por vídeo y lo arreglaron.' });
          return 'Cerrado · 5 de 5';
        },
      },
    ],
  },
  {
    id: 'C',
    titulo: 'Escalado a otro departamento',
    recorrido: ['Cliente', 'CAU · nivel 1', 'Cloud · nivel 2 de Sistemas IT', 'Resuelto'],
    canal: 'WhatsApp',
    contacto: 'lucia',
    resumen: 'El ERP no abre. Las reglas proponen Aplicaciones, pero la técnica ve que el problema está en Azure y corrige el destino.',
    pasos: [
      {
        quien: 'Cliente', titulo: 'Lucía escribe por WhatsApp',
        detalle: 'El mensaje entra por el canal conectado, se convierte en un caso y la app deduce del texto el servicio y el tipo de incidencia. Después Lucía añade una captura desde la app.',
        demuestra: ['Varios canales', 'Adjuntar evidencias'],
        ver: { contacto: 'lucia', agente: 'laura' },
        async hacer({ api, m }) {
          const r = await api.pedir(null, 'POST', '/api/canales/whatsapp', {
            telefono: '600 000 301',
            texto: 'Buenos días. No podemos abrir el ERP desde ninguna oficina: da error de conexión con el servidor. Tenemos parada la facturación.',
            impacto: 'empresa', urgencia: 'alta', nuevo: true,
          });
          m.ticketId = r.ticketId;
          await api.subir(cliente('lucia'), m.ticketId, '/demo-assets/captura-erp-error.svg', { nota: 'Captura del error al abrir el ERP' });
          return `Caso ${m.ticketId} creado desde WhatsApp`;
        },
      },
      {
        quien: 'CAU', titulo: 'Laura, del CAU, sigue la guía y encuentra la pista',
        detalle: 'Aplica el artículo KB-206 y descubre que el servidor del ERP es una máquina virtual de Azure que está detenida.',
        demuestra: ['Base de conocimiento'],
        ver: { contacto: 'lucia', agente: 'laura' },
        async hacer({ api, m }) {
          const yo = agente('laura');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/tomar', {});
          await api.pedir(yo, 'POST', T(m.ticketId) + '/kb', { articuloId: 'KB-206', veredicto: 'aplicado' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/notas', {
            texto: 'El servicio del ERP está iniciado, pero el servidor de base de datos no responde. La máquina virtual vm-erp-prod aparece detenida en el portal de Azure.',
          });
          return 'KB-206 aplicado: el fallo no es de la aplicación';
        },
      },
      {
        quien: 'CAU', titulo: 'Las reglas proponen Aplicaciones; Laura corrige a Cloud',
        detalle: 'La regla por servicio dice «ERP → Aplicaciones de negocio». Laura sabe que aquí el fallo es de plataforma, elige Cloud y explica por qué. El caso cambia de departamento.',
        demuestra: ['Reglas y criterio humano', 'Motivo de cada salto'],
        ver: { contacto: 'lucia', agente: 'laura' },
        async hacer({ api, m }) {
          const p = await api.pedir(agente('laura'), 'GET', T(m.ticketId) + '/propuesta');
          m.propuesta = p.regla;
          const corrige = !p.regla || p.regla.destino !== 'it-cloud';
          await api.pedir(agente('laura'), 'POST', T(m.ticketId) + '/escalar', {
            destino: 'it-cloud', kbNingunoAplica: true,
            motivo: 'La máquina virtual del ERP está detenida en Azure: no es un fallo de la aplicación.',
            motivoCorreccion: corrige ? 'En este cliente el ERP está alojado en una máquina virtual de Azure: el fallo es de plataforma, no de la aplicación.' : '',
          });
          return corrige
            ? `Propuesta ${p.regla ? p.regla.destinoEtiqueta : 'ninguna'} → corregida a Cloud`
            : `${p.regla.reglaId}: la regla aprendida ya propone Cloud`;
        },
      },
      {
        quien: 'Nivel 2', titulo: 'Marta, de Cloud, lo resuelve sin preguntar nada',
        detalle: 'Otro departamento, mismo ticket: recibe la captura, la nota del CAU y el motivo. Arregla la máquina virtual y resuelve.',
        demuestra: ['Historial único', 'Flujo C completo'],
        ver: { contacto: 'lucia', agente: 'marta' },
        async hacer({ api, m }) {
          const yo = agente('marta');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/tomar', {});
          await api.pedir(yo, 'POST', T(m.ticketId) + '/notas', { texto: 'La máquina se detuvo porque el disco del sistema se llenó de registros.' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/resolver', {
            solucion: 'Ampliado el disco del sistema y arrancada la máquina virtual. ERP operativo. Creada una alerta de espacio en disco.',
            codigo: 'configuracion', articuloId: 'KB-202',
          });
          return 'Resuelto por Cloud (Sistemas IT)';
        },
      },
      {
        quien: 'Cliente', titulo: 'Lucía confirma',
        detalle: 'Ha seguido en su app por qué equipo iba el caso sin tener que llamar.',
        demuestra: ['El cliente ve su caso'],
        ver: { contacto: 'lucia', agente: 'marta' },
        async hacer({ api, m }) {
          await api.pedir(cliente('lucia'), 'POST', T(m.ticketId) + '/confirmar', { puntuacion: 4, comentario: 'Todo en marcha otra vez.' });
          return 'Cerrado · 4 de 5';
        },
      },
      {
        quien: 'Dirección', titulo: 'El panel convierte la corrección en regla',
        detalle: 'Es la tercera vez que alguien corrige «ERP de Bodegas Valdeolmo → Cloud». El panel lo detecta y propone la regla; con un clic queda creada y la próxima vez la propuesta ya será la buena.',
        demuestra: ['Reglas y criterio humano'],
        ver: { contacto: 'lucia', agente: 'marta', panel: 'reglas' },
        async hacer({ api, m }) {
          const p = await api.pedir(agente('laura'), 'GET', '/api/panel');
          const patron = p.patrones.find(x => x.clienteId === 'valdeolmo' && x.servicio === 'erp' && x.elegido === 'it-cloud');
          if (!patron) return 'La regla ya existía';
          const r = await api.pedir(agente('laura'), 'POST', '/api/reglas', {
            nombre: 'ERP de Bodegas Valdeolmo (alojado en Azure)', prioridad: 105, aprendida: true,
            si: { cliente: ['valdeolmo'], servicio: ['erp'] }, entonces: { equipo: 'it-cloud' },
            porque: `Aprendida de ${patron.veces} correcciones de los técnicos: ${patron.motivo}`,
          });
          m.reglaAprendida = r.id;
          return `Creada la regla ${r.id} a partir de ${patron.veces} correcciones`;
        },
      },
    ],
  },
  {
    id: 'D',
    titulo: 'Reescalado a nivel 3',
    recorrido: ['Cliente', 'CAU · nivel 1', 'Cloud · nivel 2', 'Ciberseguridad · nivel 3', 'Resuelto'],
    canal: 'Correo',
    contacto: 'maria',
    resumen: 'Parece un problema de la web. Cloud descubre que es un ataque y el caso sube a nivel 3 con todo su historial y sus evidencias.',
    pasos: [
      {
        quien: 'Cliente', titulo: 'María escribe un correo al CAU con una captura',
        detalle: 'El correo entra por el canal conectado y se convierte en un caso. La app deduce del texto que es un servicio cloud que va lento y, al afectar a toda la empresa, su contrato Premium lo marca como prioridad crítica.',
        demuestra: ['Varios canales', 'Adjuntar evidencias'],
        ver: { contacto: 'maria', agente: 'laura' },
        async hacer({ api, m }) {
          const r = await api.pedir(null, 'POST', '/api/canales/email', {
            de: 'maria.soler@clinicasaurora.example', asunto: 'La web de cita online va lentísima',
            cuerpo: 'La web de cita online va lentísima y a ratos da error 503. Los pacientes no pueden reservar.',
            impacto: 'empresa', urgencia: 'alta', nuevo: true,
          });
          m.ticketId = r.ticketId;
          await api.subir(cliente('maria'), m.ticketId, '/demo-assets/captura-503.svg', { nota: 'Error 503 al pedir cita' });
          const t = await api.pedir(cliente('maria'), 'GET', T(m.ticketId));
          m.clasificacion = { servicio: t.servicio, tipo: t.tipo, prioridad: t.prioridad };
          return `Caso ${t.id} · ${t.prioridad}`;
        },
      },
      {
        quien: 'CAU', titulo: 'Laura, del CAU, aplica la guía de Azure y no basta',
        detalle: 'Contesta a María, sigue el artículo KB-201 y anota que el reinicio no ha mejorado nada.',
        demuestra: ['Base de conocimiento'],
        ver: { contacto: 'maria', agente: 'laura' },
        async hacer({ api, m }) {
          const yo = agente('laura');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/tomar', {});
          await api.pedir(yo, 'POST', T(m.ticketId) + '/mensajes', { texto: 'Hola, María. Soy Laura, del CAU. Lo estoy mirando ahora mismo.' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/kb', { articuloId: 'KB-201', veredicto: 'aplicado' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/notas', {
            texto: 'Reinicio del App Service sin mejora: la CPU sigue al 95 % y el número de peticiones es muy superior al habitual.',
          });
          return 'KB-201 aplicado sin éxito';
        },
      },
      {
        quien: 'CAU', titulo: 'Primer salto: las reglas proponen Cloud, de Sistemas IT',
        detalle: 'Regla por servicio. El caso sale de Servicios Gestionados y pasa a otro departamento con su motivo.',
        demuestra: ['Reglas de escalado', 'Motivo de cada salto'],
        ver: { contacto: 'maria', agente: 'laura' },
        async hacer({ api, m }) {
          const p = await api.pedir(agente('laura'), 'GET', T(m.ticketId) + '/propuesta');
          m.propuesta1 = p.regla;
          await api.pedir(agente('laura'), 'POST', T(m.ticketId) + '/escalar', {
            destino: 'it-cloud', kbNingunoAplica: true,
            motivo: 'App Service saturado incluso después de reiniciarlo: requiere análisis de plataforma.',
          });
          return `${p.regla.reglaId} → ${p.regla.destinoEtiqueta}`;
        },
      },
      {
        quien: 'Nivel 2', titulo: 'Marta, de Cloud, analiza y descubre qué es en realidad',
        detalle: 'Adjunta un extracto de los registros como evidencia interna: no falta capacidad, son miles de intentos de inicio de sesión automatizados. Es un ataque.',
        demuestra: ['Adjuntar evidencias', 'Historial único'],
        ver: { contacto: 'maria', agente: 'marta' },
        async hacer({ api, m }) {
          const yo = agente('marta');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/tomar', {});
          await api.subir(yo, m.ticketId, '/demo-assets/extracto-registros.log', { nota: 'Extracto de registros: 48 000 POST /login en diez minutos desde seis IP' });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/notas', {
            texto: 'No es un problema de capacidad. Los registros muestran miles de intentos de inicio de sesión automatizados desde seis IP: es un ataque de fuerza bruta contra el portal.',
          });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/kb', { articuloId: 'KB-203', veredicto: 'aplicado' });
          return 'Evidencia interna adjunta: es un ataque';
        },
      },
      {
        quien: 'Nivel 2', titulo: 'Segundo salto: lo reclasifica y las reglas proponen nivel 3',
        detalle: 'Marta cambia el tipo a «Incidente de seguridad». Las reglas vuelven a evaluarse desde el nivel 2 y proponen Respuesta a incidentes, nivel 3 de Ciberseguridad.',
        demuestra: ['Escalado desde cualquier nivel', 'Reglas de escalado', 'Motivo de cada salto'],
        ver: { contacto: 'maria', agente: 'marta' },
        async hacer({ api, m }) {
          const p = await api.pedir(agente('marta'), 'GET', T(m.ticketId) + '/propuesta?tipo=seguridad');
          m.propuesta2 = p.regla;
          await api.pedir(agente('marta'), 'POST', T(m.ticketId) + '/escalar', {
            destino: 'sec-ir', kbNingunoAplica: true,
            reclasificar: { tipo: 'seguridad', motivo: 'Los registros muestran un ataque, no un fallo de plataforma.' },
            motivo: 'Ataque de fuerza bruta contra el portal de citas desde seis IP. Requiere contención y análisis.',
          });
          return `${p.regla.reglaId} → ${p.regla.destinoEtiqueta}`;
        },
      },
      {
        quien: 'Nivel 3', titulo: 'Daniel, de nivel 3, lo recibe con todo',
        detalle: 'Mismo ticket: el mensaje original de María, su captura, las notas del CAU y de Cloud, los registros y el motivo de los dos saltos. No le pide nada a la clienta.',
        demuestra: ['Historial único', 'Nadie repite nada'],
        ver: { contacto: 'maria', agente: 'dani' },
        async hacer({ api, m }) {
          const yo = agente('dani');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/tomar', {});
          const t = await api.pedir(yo, 'POST', T(m.ticketId) + '/mensajes', {
            texto: 'Hola, María. Soy Daniel, de Ciberseguridad. Tengo todo lo que nos contaste y lo que han analizado mis compañeros: no necesito que repitas nada. Estamos bloqueando el ataque.',
          });
          m.alLlegarANivel3 = { evidencias: t.evidencias.length, eventos: t.eventos.length, saltos: t.ruta.length - 1 };
          return `Nivel 3 recibe ${t.evidencias.length} evidencias y ${t.eventos.length} entradas de historial`;
        },
      },
      {
        quien: 'Nivel 3', titulo: 'Contiene el ataque y resuelve',
        detalle: 'El caso termina en el tercer nivel de otro departamento.',
        demuestra: ['Flujo D completo'],
        ver: { contacto: 'maria', agente: 'dani' },
        async hacer({ api, m }) {
          const yo = agente('dani');
          await api.pedir(yo, 'POST', T(m.ticketId) + '/notas', {
            texto: 'Bloqueadas las seis IP en el cortafuegos de aplicaciones y activado el límite de intentos en /login. Sin inicios de sesión indebidos.',
          });
          await api.pedir(yo, 'POST', T(m.ticketId) + '/resolver', {
            solucion: 'Ataque bloqueado y límite de intentos activado en el acceso al portal. No hay indicios de acceso a datos de pacientes. Recomendamos activar la verificación en dos pasos.',
            codigo: 'seguridad',
          });
          return 'Resuelto en nivel 3';
        },
      },
      {
        quien: 'Cliente', titulo: 'María confirma',
        detalle: 'Ha visto pasar su caso por tres equipos sin llamar ni repetir nada.',
        demuestra: ['El cliente ve su caso'],
        ver: { contacto: 'maria', agente: 'dani' },
        async hacer({ api, m }) {
          await api.pedir(cliente('maria'), 'POST', T(m.ticketId) + '/confirmar', { puntuacion: 5, comentario: 'Nadie me pidió que repitiera nada.' });
          return 'Cerrado · 5 de 5';
        },
      },
    ],
  },
];
