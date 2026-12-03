# Léeme para la IA · Integra Asiste (Reto 06, Hackathon Integra, 3 dic 2026)

Este documento es el traspaso completo del proyecto. Está escrito para que un asistente de IA (y la persona que lo dirige) pueda continuar el trabajo sin más contexto que este archivo y el código.

> **Estado: migración terminada.** Servidor, guiones, pantallas, pruebas y documentación están adaptados a las respuestas del equipo. `npm test` pasa (19 pruebas). Lo que queda abierto está en la sección 2.

---

## 1. Qué es

**Integra Asiste** (nombre provisional) es la respuesta al Reto 06: la app con la que los clientes de Servicios Gestionados contactan con el CAU de primer nivel, con escalado a los equipos especialistas y un único ticket de principio a fin.

- Sin dependencias: Node.js 20 o superior y nada más. No hay `npm install`, ni CDN, ni fuentes externas.
- Arranca con `node server.js` y se abre en <http://localhost:4600>.
- Cinco pantallas: centro de demo (`/`), app del cliente (`/cliente/`), consola del técnico (`/tecnico/`), panel (`/panel/`) y ticketing simulado (`/ticketing/`). Además, la demo guiada (`/demo/`).

El enunciado del reto está resumido en la sección 3.

---

## 2. Estado actual

### 2.1 Qué pasó

1. Se construyó una primera versión completa y probada.
2. Llegaron las respuestas del cuestionario de una persona de Soporte N2 (sección 4) y se adaptó el proyecto a la realidad de Integra: primero configuración, servidor y guiones; después (3 dic 2026) pantallas, pruebas y documentación.

### 2.2 Comprobado

| Qué | Cómo |
| --- | --- |
| `npm test` | 19 pruebas de extremo a extremo en verde: los cuatro flujos, permisos, tiempo real, videollamada (señalización), las tres herramientas de ticketing en los dos sentidos, técnico dedicado y devolución al CAU |
| `node pruebas/verifica-pausa.mjs` | Sigue pasando; es un resumen rápido de los cuatro guiones y de la sincronización |
| Pantallas, en el navegador | Portada, panel (resumen, reglas, integración), ticketing simulado (lista, filtro, detalle), consola del técnico (devolver al CAU) y app del cliente, sin errores de consola. Demo guiada: flujo B completo con «Todo seguido», videollamada con cámara simulada incluida |

No se ha recorrido en el navegador, paso a paso, la demo guiada de los flujos A, C y D (sus guiones sí pasan por la API en `npm test`).

### 2.3 Qué cambió en las pantallas

- **Panel**: la pestaña «Integración» enseña las tres herramientas, el mapeo con una columna por cada una y la herramienta en el registro; indicador «Devueltos al CAU»; el simulador de reglas admite «ya se probó el artículo…».
- **Ticketing simulado**: lista de las tres herramientas con filtro, detalle con los nombres de campo de cada una y enlace `/ticketing/#<herramienta>/<número>`.
- **App del cliente**: canales en el orden que pidió el equipo, horario del contrato, «un técnico se está ocupando» sin nombre (`vistaCliente.nombreTecnico`), «Tu caso vuelve al CAU» y técnico habitual.
- **Consola del técnico**: botón «Devolver al CAU» (niveles 2 y 3) con su propio diálogo, herramienta junto al número externo, fuente de cada artículo y tarjeta del cliente con ticketing, técnico dedicado y horario.
- **Videollamada**: compartir pantalla se ofrece también al cliente cuando su navegador lo permite (en la mayoría de móviles no).
- **Demo**: la cámara simulada del flujo B enfoca `foto-router.svg`. `foto-punto-acceso.svg` ya no se usa y se puede borrar.

### 2.4 Decisiones abiertas

- Nombre de la app: el equipo propuso **«CAUcaso»**. Sin decidir. Se cambia en `config/organizacion.json` (`marca.nombre`) y en los títulos de los HTML y el `manifest.webmanifest`.
- Acceso del cliente: el equipo quiere las dos opciones, Microsoft 365 y usuario/contraseña. Hoy no hay inicio de sesión (se elige con quién entrar).
- Presentación para el jurado: sin empezar.
- Las respuestas del cuestionario son de una sola persona: conviene contrastarlas.

---

## 3. El reto, resumido

Construir una app de contacto con el CAU de primer nivel que: aplique reglas de escalado a las áreas especialistas (de Servicios Gestionados y de otros departamentos), se integre con la herramienta de ticketing, ofrezca varios canales, permita adjuntar evidencias, consulte la base de conocimiento y ofrezca vídeo bidireccional.

Cuatro recorridos que la app tiene que resolver:

| Flujo | Recorrido |
| --- | --- |
| A | Cliente → CAU (nivel 1) → resuelto |
| B | Cliente → CAU → nivel 2 de Servicios Gestionados → resuelto |
| C | Cliente → CAU → nivel 2 de otro departamento → resuelto |
| D | Cliente → CAU → nivel 2 de otro departamento → nivel 3 → resuelto |

Lo que implican: un único ticket de principio a fin (nadie vuelve a pedir al cliente lo que ya contó); escalado desde cualquier nivel; motivo de cada salto (quién, a quién y por qué); las reglas proponen y el técnico puede corregir; el cliente siempre sabe el estado de su caso y qué equipo lo lleva.

Criterios de aceptación propuestos: recorrer los cuatro flujos en la demo; en el D, el ticket llega a nivel 3 con todo su historial y sus evidencias; el cliente abre casos por varios canales, adjunta evidencias y ve el estado; antes de escalar, la app propone artículos de la base de conocimiento.

---

## 4. Respuestas del equipo y cómo se han aplicado

Fuente: un cuestionario (`cuestionario-equipo.html`) respondido por **una** persona de Servicios Gestionados, nivel 2. La respuesta original está en `docs/respuestas-cuestionario/`. Es una sola opinión: conviene contrastarla.

| Respuesta | Cómo se ha aplicado | Estado |
| --- | --- | --- |
| Herramientas de ticketing: **Jira, EKTNET y ServiceNow** | Un adaptador por herramienta; cada cliente usa la suya (`clientes.json` → `ticketing`). Tres simuladores con su numeración y su vocabulario de campos | Hecho |
| El ticket debe «vivir» en la herramienta de ticketing; la app es la cara hacia el cliente | Es el diseño: la app sincroniza todo por el conector | Hecho |
| En Servicios Gestionados hay **Soporte N2 y Soporte N3** | Equipos `sg-n2` y `sg-n3`. Redes pasa a ser otro departamento | Hecho |
| Se escala a: Sistemas IT/Cloud, Ciberseguridad/SOC, Redes, Desarrollo, Datos/BI/IA, ERP, Comercial y administración, fabricante | Un equipo por cada uno en `organizacion.json` y reglas para llegar a todos | Hecho |
| Nivel 3: especialistas sénior de cada departamento y Ciberseguridad | `sg-n3`, `it-arq`, `sec-ir` y `ext-fab` (fabricante) | Hecho |
| Cuando un nivel 2 ve que el caso no es suyo, **lo devuelve al CAU** | Devolución al CAU como acción propia (sin exigir KB ni contar como corrección) y medida aparte. Además sigue permitido el salto directo entre departamentos, que es lo que pide el reto | Hecho |
| Deciden el destino: tipo, servicio, prioridad, palabras clave y **pruebas realizadas** | Condición nueva `probado` en las reglas (R-05) y regla por prioridad (R-06) | Hecho |
| Clientes especiales: VIP, técnico dedicado, sector crítico, seguridad siempre a Ciberseguridad | Contrato Premium, `tecnicoDedicado` en el cliente, R-01 (protocolo sanitario), R-02 y R-04 | Hecho |
| La prioridad **viene fijada por el contrato**; los plazos dependen del contrato | Cada contrato tiene su matriz impacto × urgencia y su tabla de plazos (`catalogo.json` → `contratos`) | Hecho |
| Horario del CAU: depende | `horario` por contrato | Hecho |
| Canales imprescindibles: llamada, formulario, correo y WhatsApp | Los cuatro flujos de la demo entran por esos cuatro canales. Chat y vídeo se mantienen | Hecho |
| La base de conocimiento está en cuatro sitios (ticketing, Confluence, SharePoint, wiki) | Cada artículo lleva su `fuente`; la idea es un buscador único | Hecho |
| El cliente debería ver ayuda para lo sencillo | Ya era así | Hecho |
| Vídeo: ver un equipo físico con la cámara del móvil y que el cliente comparta pantalla | Flujo B rehecho: se enseña el router por vídeo. Compartir pantalla se ofrece en la consola y al cliente cuando su navegador lo permite | Hecho (compartir pantalla, sin probar) |
| El cliente debe ver estado, plazo e historial (no marcó el nombre del técnico) | `vistaCliente.nombreTecnico: false`: el cliente ve el equipo, no el nombre. El equipo que lo lleva se mantiene porque lo exige el reto | Hecho |
| Lo que más duele: llega sin información y se pierden capturas, logs y notas | Es lo que resuelven el resumen de traspaso y las evidencias que viajan con el caso. Buen argumento para la presentación | Hecho |
| Ejemplos reales: A «desbloqueo de usuario bloqueado»; B «VPN configurada con los parámetros correctos que no conecta»; C «una alerta SOC» | A y B son ahora los casos de la demo. La alerta del SOC está en los datos de ejemplo, en la regla R-04 y en el artículo KB-111. El flujo C de la demo mantiene el ejemplo del enunciado (cloud) porque es el que permite enseñar la corrección humana y el aprendizaje de reglas | Hecho |
| Nombre propuesto: «CAUcaso» | Sin aplicar: decisión pendiente | Abierto |

---

## 5. Arquitectura

```
server.js              servidor HTTP, rutas de la API, estáticos y arranque
src/
  datos.js             carga config/, índices, etiquetas y persistencia en data/db.json
  texto.js             normalización, raíces de palabra y búsqueda de frases en español
  inteligencia.js      clasificador de texto, buscador de la KB y motor de reglas
  dominio.js           ciclo de vida del caso y vistas (técnico y cliente)
  ticketing.js         conector: cola persistente + vocabulario de cada herramienta
  simulador-itsm.js    simulador de Jira, ServiceNow y EKTNET
  video.js             señalización de la videollamada (WebRTC)
  vivo.js              tiempo real: WebSocket hecho a mano, solo servidor → navegador
  panel.js             indicadores, patrones de corrección y reglas
  semilla.js           datos de ejemplo (40 casos históricos y 7 abiertos)
config/                organizacion, catalogo, clientes, reglas y kb
public/comun/          base.css, nucleo.js (DOM, API, tiempo real, formatos) y video.js
public/{cliente,tecnico,panel,ticketing,demo}/
public/demo/guiones.js los cuatro flujos: los usan la demo guiada y las pruebas
pruebas/               flujos.mjs (`npm test`) y verifica-pausa.mjs (resumen rápido)
```

Ideas clave:

- **Un caso = un objeto** con `eventos` (historial), `evidencias`, `ruta` (por dónde ha pasado) y `kb` (qué se ha probado). Al escalar cambia de `equipo` y `nivel`; nada se copia ni se pierde.
- **Dos vistas del mismo caso**: `vistaAgente` (todo) y `vistaPublica` (lo que ve el cliente: sin notas, sin evidencias internas y sin el motivo interno del escalado, sustituido por un mensaje pensado para él).
- **Bus interno** (`bus` en `datos.js`): `ticket` (difundir por WebSocket), `sync` (encolar hacia ticketing), `integracion`, `itsm`, `reglas`.
- **Identidad de demo**: cabeceras `X-IA-Rol` (`cliente` o `agente`) y `X-IA-Id`. No hay autenticación real.
- **Base de datos**: `data/db.json`. Se regenera sola si cambia la configuración o `VERSION_DB` (`datos.js`).
- **Interfaz**: JavaScript sin librerías. `h()` construye DOM (todo texto entra como nodo de texto) y `repintar()` vuelve a pintar conservando el foco y el desplazamiento. Las zonas tipo chat llevan `data-sk-fin`.

### Reglas de escalado (`config/reglas.json`)

Cada regla: `{ id, prioridad, activa, nombre, si, entonces: { equipo }, porque }`. Condiciones de `si` (todas deben cumplirse; dentro de cada lista basta una): `cliente`, `contrato`, `tipo`, `servicio`, `prioridadCaso`, `nivelOrigen`, `equipoOrigen`, `palabras` y `probado`. Gana la de mayor prioridad cuyo destino no sea el equipo actual ni baje de nivel. El técnico puede elegir otro destino: queda como corrección con su motivo, y `panel.js` detecta correcciones repetidas (mismo cliente y servicio) y propone convertirlas en regla.

### Ticketing (`src/ticketing.js`)

`HERRAMIENTAS` define para cada una prefijo y numeración, nombres de campos, estados y prioridades. `herramientaDe(caso)` elige según el cliente. `camposItsm(caso)` traduce el caso a ese vocabulario. El `adaptador` tiene cuatro funciones (`crear`, `actualizar`, `comentar`, `adjuntar`) que hoy llaman al simulador. **El simulador imita el vocabulario de cada herramienta, no su API real.** De EKTNET no conocemos la API: su vocabulario es genérico.

Para conectar las reales habrá que escribir esas cuatro funciones contra cada API (y confirmarlo en su documentación). Punto de partida habitual: en Jira, crear incidencias y comentarios por su API REST (los comentarios internos, por la API de Service Management); en ServiceNow, la Table API sobre `incident` (los comentarios y las notas de trabajo son campos del propio registro).

---

## 6. API

Todas las rutas de casos exigen identidad. Devuelven JSON; los errores, `{ error }` con el código HTTP.

| Ruta | Para qué |
| --- | --- |
| `GET /api/arranque` | Configuración para las pantallas |
| `GET/POST /api/tickets`, `GET /api/tickets/:id` | Listar, abrir y leer casos (vista según el rol) |
| `POST /api/tickets/:id/mensajes` · `notas` · `evidencias` | Conversación, notas internas y adjuntos (el archivo va en el cuerpo, con `X-IA-Nombre`) |
| `POST /api/tickets/:id/tomar` · `espera` · `clasificar` · `kb` | Trabajo del técnico |
| `GET /api/tickets/:id/propuesta` | Artículos sugeridos y destino que proponen las reglas |
| `POST /api/tickets/:id/escalar` | `{ destino, motivo, motivoCorreccion?, kbNingunoAplica?, reclasificar?, resumen?, mensajeCliente? }` |
| `POST /api/tickets/:id/resolver` · `confirmar` · `reabrir` | Cierre |
| `POST /api/tickets/:id/video/(llamar\|responder\|senal\|colgar)` | Videollamada |
| `GET /api/kb`, `GET /api/kb/:id`, `POST /api/clasificar` | Base de conocimiento y clasificador |
| `POST /api/canales/whatsapp` · `email` | Entrada por canal (`nuevo: true` fuerza caso nuevo) |
| `GET/POST /api/reglas`, `PATCH /api/reglas/:id`, `POST /api/reglas/simular` | Reglas |
| `GET /api/panel`, `GET /api/integracion`, `POST /api/integracion/caida` | Panel e integración |
| `POST /api/integracion/webhook` | Aviso desde la herramienta de ticketing |
| `POST /api/demo/reiniciar` | Volver a los datos de partida |
| `WS /api/vivo?rol=&id=&peer=` | Tiempo real |
| `/sim/itsm/<herramienta>/api/v1/…` | Simulador de ticketing (token `demo-integra-asiste`) |

---

## 7. Arrancar, probar y enseñar

```
node server.js                  # http://localhost:4600
npm test                        # 19 pruebas de extremo a extremo
node pruebas/verifica-pausa.mjs # resumen rápido de los cuatro guiones
node server.js --lan            # accesible en la red local; con certs/ sirve también HTTPS en el 4643
```

Demo guiada: `/demo/`, botón «Siguiente paso» o «Todo seguido», pestañas A, B, C y D. Cada flujo entra por un canal distinto (teléfono, formulario, WhatsApp y correo). «Reiniciar datos» deja todo como al principio.

---

## 8. Decisiones que conviene respetar

- Sin dependencias y sin Internet: es lo que hace que la demo no falle.
- Todo explicable: cada propuesta dice qué regla la ha producido y por qué.
- El cliente nunca ve lo interno. Si se añade un tipo de evento, hay que decidir en `eventoPublico` qué sale.
- Los guiones de la demo son las pruebas: lo que se enseña es lo que se comprueba.
- Lo que depende de Integra va en `config/`, no en el código.
- Honestidad en la demo: lo simulado está rotulado como simulado.

---

## 9. Real y simulado

Real y probado: flujos, reglas, buscador, permisos, tiempo real, subida de evidencias, videollamada WebRTC y conector con cola y reintentos.

Simulado o sin probar:

- Las tres herramientas de ticketing son simuladores. No se ha probado contra ninguna real.
- WhatsApp y correo entran por webhook; no hay cuentas reales conectadas.
- No hay inicio de sesión.
- La videollamada solo se ha probado con cámara simulada y las dos pantallas en el mismo equipo. Con cámara real o un móvil en la red, sin probar.
- El SLA cuenta tiempo natural, sin calendario laboral.
- Clientes, técnicos, teléfonos y correos son inventados.

---

## 10. Estilo del código

- Español en nombres, comentarios y textos. Comentarios que explican el porqué.
- Módulos ES. Sin compilación.
- En la interfaz, nunca `innerHTML` con texto de usuario: siempre `h()`.
- Textos de la interfaz en frases normales, sin mayúsculas de título y sin jerga.
