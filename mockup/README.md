# Mockup · App de Atención Técnica de Integra (Reto 6)

Prototipo navegable, sin dependencias ni backend. Todos los datos son ficticios y se guardan en el navegador.

## Cómo abrirlo

- Doble clic en `index.html` (un único fichero con todo dentro: se puede copiar o enviar tal cual), o
- `node mockup/serve.js` desde la raíz del repo y abrir <http://localhost:5173>.

Para la demo va mejor a pantalla completa, con 1280 px de ancho o más, en *Vista dividida*. También se puede abrir en dos
ventanas del mismo navegador (la app del cliente en una y la consola en otra): los cambios se sincronizan solos.

## Qué enseña

| Requisito del reto | Dónde verlo |
| --- | --- |
| Varios canales de contacto | App del cliente › *Abrir un caso* (app, chat, llamada, vídeo, WhatsApp, email) |
| Adjuntar evidencias | Alta del caso y pestaña *Evidencias*; también las capturas de la videollamada |
| Consulta de la base de conocimiento | Al describir el problema (cliente) y en el paso 1 de *Escalar* (técnico) |
| Reglas de escalado + criterio humano | Diálogo *Escalar* (propuesta, destino corregible, motivo obligatorio) y *Reglas de escalado* |
| Un único ticket de principio a fin | Historial del ticket: cada salto guarda quién, a quién, por qué y con qué regla |
| El cliente sabe dónde está su caso | Pantalla del caso: equipo que lo lleva y recorrido |
| Integración con ticketing | Identificador `TK-…` en cada ticket y registro en *Integraciones* |
| Vídeo bidireccional | Botón *Vídeo* (técnico) o *Videollamada* (cliente): señalar en pantalla y guardar capturas |

## Guion de demo

La barra inferior recorre los cuatro flujos de la sección 03 (A, B, C y D). Cada paso se puede hacer a mano
en la app o con **Hacer este paso**. *Reiniciar* devuelve el estado inicial: conviene pulsarlo antes de empezar,
porque el navegador recuerda lo que se hizo en el ensayo.

| Criterio de aceptación | Cómo se demuestra |
| --- | --- |
| Los cuatro flujos, de principio a fin | Flujos A, B, C y D del guion; al terminar, la barra los marca todos como completados |
| En el D, el ticket llega a nivel 3 con todo y el cliente no repite nada | Flujo D, último paso: aviso «Llega con todo su contexto» en la consola de Seguridad y recorrido en el móvil |
| Varios canales, evidencias y estado siempre visible | Cada flujo entra por un canal distinto (llamada, app, WhatsApp, chat); pestañas *Estado* y *Evidencias* del caso |
| Antes de escalar se proponen artículos | Paso 1 del diálogo *Escalar*; queda anotado qué artículos se probaron |

## Qué es simulado

- La herramienta de ticketing, los canales (telefonía, WhatsApp, email) y la base de conocimiento son datos de ejemplo en `src/js/data.js`.
- La videollamada usa una imagen simulada; el botón de cámara del móvil activa la cámara real del equipo si el navegador lo permite.
- Los equipos, las reglas `R1`–`R7`, los clientes y las personas son inventados: hay que sustituirlos por los reales.
- Los ficheros que se adjuntan de verdad solo viven en esa ventana: al recargar se ven con una miniatura genérica.

## Estructura

`index.html` se genera a partir de `src/`: no lo edites a mano. Para cambiar algo, edita `src/` y ejecuta
`node mockup/build.js` para regenerarlo. Con `serve.js` en marcha, <http://localhost:5173> monta siempre la última
versión de `src/` (y <http://localhost:5173/src/index.html> sirve los ficheros sueltos, más cómodos para depurar).

- `src/js/data.js`: equipos, reglas, artículos de KB y los cuatro casos de ejemplo.
- `src/js/store.js`: estado, motor de reglas, sugerencias de KB y operaciones sobre tickets.
- `src/js/client.js`: app del cliente. `src/js/console.js`, `src/js/pages.js`, `src/js/modals.js`: consola del técnico.
- `src/js/demo.js`: guion de demo. `src/js/main.js`: arranque y eventos. `src/js/icons.js`: iconos e ilustraciones.
- `src/css/`: estilos (`base.css`, `client.css`, `console.css`).
- `build.js`: monta `index.html`. `serve.js`: servidor local sin dependencias.
