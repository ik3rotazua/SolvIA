# Mockup · App de Atención Técnica de Integra (Reto 6)

Prototipo navegable, sin dependencias ni backend. Todos los datos son ficticios y se guardan en el navegador.

## Cómo abrirlo

- Doble clic en `index.html`, o
- `node mockup/serve.js` desde la raíz del repo y abrir <http://localhost:5173>.

Abierto en dos ventanas a la vez (por ejemplo, la app del cliente en una y la consola en otra), los cambios se sincronizan solos.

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
en la app o con **Hacer este paso**. *Reiniciar* devuelve el estado inicial.

## Qué es simulado

- La herramienta de ticketing, los canales (telefonía, WhatsApp, email) y la base de conocimiento son datos de ejemplo en `js/data.js`.
- La videollamada usa una imagen simulada; el botón de cámara del móvil activa la cámara real del equipo si el navegador lo permite.
- Los equipos, las reglas `R1`–`R7`, los clientes y las personas son inventados: hay que sustituirlos por los reales.

## Estructura

- `js/data.js`: equipos, reglas, artículos de KB y los cuatro casos de ejemplo.
- `js/store.js`: estado, motor de reglas, sugerencias de KB y operaciones sobre tickets.
- `js/client.js`: app del cliente. `js/console.js`, `js/pages.js`, `js/modals.js`: consola del técnico.
- `js/demo.js`: guion de demo. `js/main.js`: arranque y eventos.
