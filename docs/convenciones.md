# Convenciones

## Idioma

- Documentación, textos de la interfaz y mensajes de commit, en español.
- El código va en inglés: nombres de archivos, clases, componentes, métodos, propiedades, variables y pruebas. Los términos del dominio se traducen siempre igual (case, team, level, escalation, return, evidence, article, rule, contract).
- Un mismo concepto se llama igual en la aplicación, en el contrato y en el servicio.

## Código limpio

- Sin comentarios en el código. Lo que necesite explicación se resuelve con un nombre mejor o va en el `README.md` de la pieza.
- Sin código basura: nada sin usar, ni restos de plantillas, ni código comentado, ni configuración por defecto que no se usa.
- Lo que ya existe en español (las aplicaciones de `frontend/` que dejó T-001) se renombra en la tarea T-009; hasta entonces, el código nuevo ya sigue esta regla.

## Glosario de nombres

Todo lo que tiene nombre en el código va en inglés, también servicios, carpetas, proyectos, eventos y rutas HTTP. Estos son los nombres canónicos; no se inventan otros.

| En español (MVP y documentos antiguos) | En inglés |
| --- | --- |
| Servicios `Identidad`, `Casos`, `Escalado`, `Conocimiento`, `Evidencias` | `Identity`, `Cases`, `Escalation`, `Knowledge`, `Evidence` |
| Servicios `Canales`, `TiempoReal`, `Analitica`, `SimuladorItsm` | `Channels`, `Realtime`, `Analytics`, `ItsmSimulator` |
| Servicios `Gateway`, `Ticketing` | Igual |
| `Compartido` | `Shared` |
| `asistente-ia` | `ai-assistant` |
| Proyectos de pruebas `.Pruebas` | `.Tests` |
| Aplicaciones `cliente`, `tecnico`, `panel` | `customer`, `technician`, `panel` |
| `/salud` | `/health` |
| `/api/casos`, `/api/canales`… | `/api/cases`, `/api/channels`… |
| Eventos `CasoCreado`, `CasoEscalado`, `EvidenciaAdjuntada` | `CaseCreated`, `CaseEscalated`, `EvidenceAttached` |
| caso, equipo, nivel, escalado, devolución | case, team, level, escalation, return |
| evidencia, artículo, regla, contrato | evidence, article, rule, contract |
| cliente, técnico | customer, technician |
| estado, prioridad, canal | status, priority, channel |
| Carpeta `datos/` | `data/` |
| Carpeta `tasks/herramientas/` y sus comandos `listar`, `tomar`, `comprobar` | `tasks/tools/`, `list`, `take`, `check` |

El MVP no se renombra: sus archivos, rutas y funciones (`mvp/src/dominio.js`, `/api/canales`…) se citan como están. Tampoco cambian los nombres de los archivos de `docs/` y `tasks/`, los identificadores de las tareas ni sus ramas.

## Nombres

| Qué | Cómo | Ejemplo |
| --- | --- | --- |
| Servicio (.NET) | PascalCase, en `services/` | `services/Cases` |
| Servicio (otro lenguaje) | kebab-case | `services/ai-assistant` |
| Proyecto de Angular | minúsculas | `frontend/projects/technician` |
| Componente de la librería | prefijo `ig-` | `ig-status-chip` |
| Evento | sustantivo + participio | `CaseEscalated` |
| Rama de una tarea | `tarea/<id>-<nombre>` | `tarea/T-010-servicio-casos` |

## Commits

- Uno por paso con sentido, con el identificador de la tarea delante: `T-010: alta y lectura de casos`.
- El mensaje dice qué cambia y por qué, no cómo.

## Pruebas

- Cada tarea se entrega con pruebas de lo que añade y con todas las existentes en verde.
- Los cuatro flujos del reto (A, B, C y D) tienen su prueba de extremo a extremo. Los guiones están en `mvp/public/demo/guiones.js` y las expectativas en `mvp/pruebas/flujos.mjs`: son la definición de «funciona».

## Documentación

- Cada aplicación y cada servicio tiene su `README.md`: qué hace, cómo se arranca, de qué depende.
- Si una tarea cambia cómo funciona algo descrito en `docs/`, actualiza `docs/` en la misma tarea, siempre que el archivo esté entre sus rutas. Si no lo está, lo anota en la tarea.
- Lo simulado se rotula como simulado, en la interfaz y en la documentación.

## Seguridad

- Sin secretos en el repositorio. La configuración local va en ficheros ignorados por git, con un ejemplo versionado.
- En la interfaz, el texto de un usuario nunca se inserta como HTML.
- El cliente solo ve lo suyo y nunca lo interno; se comprueba en el servidor y tiene pruebas.
