# Integra Asiste · Reto 06

La app con la que los clientes de Servicios Gestionados contactan con el CAU de primer nivel, con escalado a los equipos especialistas y **un único ticket de principio a fin**.

Tiene cinco pantallas y funciona entera con un solo comando, sin instalar dependencias:

| Pantalla | Dirección | Para qué |
| --- | --- | --- |
| Centro de demo | `/` | Punto de partida: los cuatro flujos y la lista de requisitos del reto |
| App del cliente | `/cliente/` | Contactar por seis canales, adjuntar evidencias y seguir el caso |
| Consola del técnico | `/tecnico/` | CAU y especialistas: cola, historial completo, base de conocimiento, escalado y devolución al CAU |
| Panel | `/panel/` | Indicadores, reglas de escalado y estado de la integración |
| Ticketing simulado | `/ticketing/` | La «otra parte» de la integración: Jira, ServiceNow y EKTNET simuladas |

## Arrancar

Hace falta Node.js 20 o superior. Nada más.

```
node server.js
```

Y abrir <http://localhost:4600>.

Para comprobar que todo funciona:

```
npm test
```

Son 19 pruebas de extremo a extremo que arrancan su propio servidor y recorren por la API los cuatro flujos del reto, los permisos, el tiempo real, la videollamada, la integración con las tres herramientas de ticketing en los dos sentidos, el técnico dedicado y la devolución al CAU.

## La demo en cinco minutos

1. Abre <http://localhost:4600> y pulsa **Empezar la demo guiada**.
2. A la izquierda está el guion; en el centro, el móvil del cliente; a la derecha, la consola del técnico. Son las dos aplicaciones reales.
3. Pulsa **Siguiente paso** (o **Todo seguido**). Cada paso llama a la API y las dos pantallas se actualizan solas.
4. Recorre los flujos A, B, C y D con las pestañas de arriba. Cada uno entra por un canal distinto:
   - **A** · teléfono · lo resuelve el CAU con la base de conocimiento.
   - **B** · formulario · una VPN bien configurada que no conecta: escala a Soporte N2 (nivel 2 de Servicios Gestionados) y se resuelve con una videollamada.
   - **C** · WhatsApp · las reglas proponen Aplicaciones, la técnica corrige a Cloud y el panel convierte la corrección en regla.
   - **D** · correo · CAU → Cloud → Ciberseguridad (nivel 3), con todo el historial y las evidencias.
5. Al terminar un flujo, abre el **Panel** y el **Ticketing simulado** desde los enlaces del resumen.

En cualquier momento puedes tocar a mano el móvil o la consola. **Reiniciar datos** deja todo como al principio.

## Qué pide el reto y dónde está

| Requisito | Cómo se resuelve | Dónde verlo |
| --- | --- | --- |
| Reglas de escalado (SG y otros departamentos) | 21 reglas por tipo, servicio, cliente, contrato, prioridad, palabras del texto o pruebas ya realizadas; explican por qué proponen cada destino | Panel › Reglas (con simulador) |
| Integración con ticketing | Conector con cola y reintentos; cada cliente en su herramienta (Jira, ServiceNow o EKTNET, simuladas); alta, cambios, comentarios y adjuntos por API; notas de vuelta por webhook | Panel › Integración, `/ticketing/` |
| Varios canales | Formulario, teléfono, WhatsApp, correo, videollamada y chat | App del cliente |
| Adjuntar evidencias | Fotos, capturas (también pegando), archivos y fotogramas de la videollamada | Flujos B y D |
| Base de conocimiento | 21 artículos, cada uno con su fuente (Confluence, SharePoint, wiki interna o ticketing); se proponen al cliente antes de abrir y al técnico antes de escalar | App › Ayuda, diálogo de escalado |
| Vídeo bidireccional | WebRTC de navegador a navegador, con compartir pantalla y captura | Flujo B |
| Un único ticket | Mensajes, notas, evidencias y lo ya probado viajan con el caso | Flujo D |
| Escalado desde cualquier nivel | Cualquier equipo escala a cualquier otro, o devuelve el caso al CAU si no es suyo; las reglas se reevalúan desde donde esté | Flujo D, botón «Devolver al CAU» |
| Motivo de cada salto | Quién, a quién, por qué y con qué regla | Consola, historial del caso |
| Reglas y criterio humano | El técnico corrige el destino explicando el motivo; el panel aprende de las correcciones | Flujo C |
| El cliente sabe dónde está su caso | Estado, equipo, nivel y plazo en tiempo real (el nombre del técnico se puede enseñar o no: `vistaCliente.nombreTecnico`) | App del cliente |
| Antes de escalar se propone la KB | El diálogo no deja escalar sin revisar los artículos sugeridos | Consola › Escalar |

## Cómo está hecho

```
server.js              servidor HTTP, rutas de la API y ficheros estáticos
src/
  dominio.js           ciclo de vida del caso: alta, notas, evidencias, escalado, resolución
  inteligencia.js      clasificador de texto, buscador de la KB y motor de reglas
  ticketing.js         conector con las herramientas de ticketing (cola + vocabulario de cada una)
  simulador-itsm.js    simulador de Jira, ServiceNow y EKTNET, con su propia API
  video.js, vivo.js    señalización de la videollamada y tiempo real (WebSocket)
  panel.js             indicadores y aprendizaje de reglas
  semilla.js           datos de ejemplo
config/                todo lo que depende de cómo trabaja Integra (ver abajo)
public/                las cinco pantallas, sin compilación ni librerías externas
pruebas/flujos.mjs     pruebas de extremo a extremo (`npm test`)
```

Decisiones que conviene conocer:

- **Sin dependencias.** Solo módulos de Node y JavaScript de navegador. No hay `npm install`, ni CDN, ni fuentes externas: funciona sin Internet.
- **Explicable.** El clasificador, el buscador y las reglas son deterministas. Cada propuesta dice por qué ha salido (regla aplicada, condiciones cumplidas, palabras que coinciden).
- **El cliente nunca ve lo interno.** El servidor le envía una vista filtrada: sin notas, sin evidencias internas y sin el motivo interno del escalado, sustituido por un mensaje pensado para él.
- **Los guiones de la demo son las pruebas.** `public/demo/guiones.js` lo ejecutan tanto la demo guiada como `npm test`.

## Adaptarlo a la realidad de Integra

Todo lo que es «de Integra» está en `config/` y se cambia sin tocar código:

| Fichero | Contenido |
| --- | --- |
| `organizacion.json` | Nombre de la app, datos de contacto del CAU, departamentos, equipos, niveles, técnicos y qué ve el cliente |
| `catalogo.json` | Servicios, tipos de incidencia, canales y contratos (cada uno con su matriz de prioridad, sus plazos y su horario) |
| `clientes.json` | Clientes, contrato, herramienta de ticketing, técnico dedicado, servicios contratados y contactos |
| `reglas.json` | Reglas de escalado iniciales |
| `kb.json` | Artículos de la base de conocimiento |

Al cambiar cualquiera de ellos y reiniciar, los datos de ejemplo se regeneran solos.

Los equipos salen de las respuestas de una persona de Soporte N2 al cuestionario (`cuestionario-equipo.html`, respuestas en `docs/respuestas-cuestionario/`): es una sola opinión y conviene contrastarla. Los clientes, técnicos, teléfonos y correos son **de ejemplo**.

## Conectar las herramientas de ticketing reales

Cada cliente trabaja con una herramienta (`clientes.json` → `ticketing`). `src/ticketing.js` separa la cola (persistente, con reintentos) del **adaptador**, que son cuatro funciones: `crear`, `actualizar`, `comentar` y `adjuntar`, y guarda en `HERRAMIENTAS` el vocabulario de cada una (nombres de campos, estados, prioridades y numeración). El adaptador incluido habla por HTTP con el simulador, que imita ese vocabulario pero **no la API real** de cada herramienta. Para conectar una real:

1. Escribir esas cuatro funciones contra su API (y confirmarlo en su documentación).
2. Ajustar su entrada en `HERRAMIENTAS`: es el mapeo de campos que enseña el panel. Los campos `cf_…` de Jira y `u_…` de ServiceNow son personalizados; de EKTNET no conocemos la API y su vocabulario es genérico.
3. Apuntar su webhook de «nota añadida» a `POST /api/integracion/webhook`.

## Canales conectados

WhatsApp y correo entran por webhook. Para simular un mensaje entrante:

```
curl -X POST http://localhost:4600/api/canales/whatsapp -H "Content-Type: application/json" -d "{\"telefono\":\"600 000 301\",\"texto\":\"No podemos abrir el ERP\"}"
curl -X POST http://localhost:4600/api/canales/email -H "Content-Type: application/json" -d "{\"de\":\"sara.diez@gestorialumen.example\",\"asunto\":\"No puedo imprimir\",\"cuerpo\":\"La impresora aparece sin conexión\"}"
```

Un segundo mensaje del mismo remitente con un caso abierto por ese canal se añade al mismo caso.

## Videollamada

Es WebRTC real: el vídeo va de navegador a navegador y el servidor solo presenta a las partes.

- En la demo guiada se usa por defecto una **cámara simulada**, porque las dos pantallas están en el mismo equipo. Se puede desmarcar para usar la cámara real.
- Si las dos pantallas están en el mismo navegador, el sonido se silencia solo para evitar acoples.
- Entre redes distintas hará falta un servidor STUN/TURN: se indica en `config/organizacion.json`, en `video.iceServers`.

### Demo con un móvil real

```
node server.js --lan
```

El servidor queda accesible en la red local y muestra la dirección. Para que el móvil pueda usar la cámara hace falta HTTPS; con un certificado en `certs/` el servidor lo sirve también en el puerto 4643:

```
mkdir certs
openssl req -x509 -newkey rsa:2048 -nodes -days 30 -keyout certs/clave.pem -out certs/cert.pem -subj "/CN=integra-asiste"
```

`openssl` viene con Git para Windows (desde Git Bash hay que escribir `//CN=integra-asiste`, con dos barras). El móvil avisará de que el certificado no es de confianza: es lo esperado con uno autofirmado.

## Lo que es real y lo que está simulado

Real y probado: los cuatro flujos, el motor de reglas, el buscador de la KB, los permisos, el tiempo real, la subida de evidencias, la videollamada (con cámara simulada y las dos pantallas en el mismo equipo) y el conector de ticketing con su cola.

Simulado o pendiente:

- **Las tres herramientas de ticketing** son simuladores incluidos en el proyecto. El conector está completo, pero no se ha probado contra ninguna herramienta real.
- **La videollamada** no se ha probado con cámara real ni con un móvil en la red.
- **WhatsApp y correo** entran por webhook, pero no hay cuenta de WhatsApp Business ni buzón conectados.
- **No hay inicio de sesión.** En la demo se elige con quién entrar. El equipo pide las dos opciones para el cliente: Microsoft 365 y usuario con contraseña.
- **El SLA** cuenta tiempo natural, sin calendario laboral.
- **Los datos** se guardan en un fichero (`data/db.json`), suficiente para la demo.

## Créditos

Iconos de [Feather](https://feathericons.com) (licencia MIT), incluidos en el código.
