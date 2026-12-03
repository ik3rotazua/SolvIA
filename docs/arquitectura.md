# Arquitectura

Cómo se divide el producto en aplicaciones y servicios. El reparto sale de las piezas que ya existen en el MVP; lo que aquí es elección de tecnología está marcado como propuesta en [decisiones.md](decisiones.md).

## Vista general

```
 Aplicaciones (Angular 21)                 Servicios (.NET 10)
 ┌────────────┐ ┌────────────┐ ┌───────┐
 │  customer  │ │ technician │ │ panel │
 └─────┬──────┘ └─────┬──────┘ └───┬───┘
       └──────────────┼────────────┘
                      │ HTTP + tiempo real
                ┌─────▼─────┐
                │  Gateway  │  entrada única, identidad
                └─────┬─────┘
   ┌─────────┬────────┼───────────┬──────────┬──────────┐
┌──▼──┐ ┌────▼─────┐ ┌▼────────┐ ┌▼───────┐ ┌▼───────┐ ┌▼───────┐
│Cases│ │Escalation│ │Knowledge│ │Evidence│ │Realtime│ │Identity│
└──┬──┘ └──────────┘ └─────────┘ └────────┘ └────────┘ └────────┘
   │ eventos (bus de mensajes)
   ├──────────────┬─────────────┐
┌──▼──────┐ ┌─────▼────┐ ┌──────▼─────┐      ┌──────────────┐
│Ticketing│ │ Analytics│ │  Realtime  │      │ ai-assistant │ (Python, más adelante)
└──┬──────┘ └──────────┘ └────────────┘      └──────────────┘
   │ API de cada herramienta
 Jira · ServiceNow · EKTNET            Channels ──► Cases   (WhatsApp, correo)
```

Los nombres del diagrama y de las tablas son los del código, que va en inglés: ver el glosario de [convenciones.md](convenciones.md#glosario-de-nombres). El MVP conserva sus nombres en español.

## Aplicaciones

Las tres viven en el mismo workspace de Angular y comparten la librería `ui`. Detalle en [frontend.md](frontend.md).

| Aplicación | Para quién | Qué hace | En el MVP |
| --- | --- | --- | --- |
| `customer` | Clientes de Servicios Gestionados | Abrir casos por varios canales, adjuntar evidencias, consultar la ayuda y seguir el caso | `mvp/public/cliente/` |
| `technician` | CAU y equipos especialistas | Cola, historial, base de conocimiento, escalado, devolución al CAU y videoasistencia | `mvp/public/tecnico/` |
| `panel` | Dirección y responsables | Indicadores, reglas de escalado con simulador y estado de la integración | `mvp/public/panel/` |

`customer` y `technician` son los nombres destino. En `frontend/` los proyectos todavía se llaman `cliente` y `tecnico`, como los dejó T-001; los renombra la tarea T-009.

## Servicios

Cada servicio es dueño de sus datos: ningún otro lee su base de datos. Detalle en [backend.md](backend.md).

| Servicio | Responsabilidad | En el MVP |
| --- | --- | --- |
| `Gateway` | Entrada única para las aplicaciones: enruta, valida la identidad y aplica límites | `mvp/server.js` (rutas) |
| `Identity` | Quién entra y con qué permisos: clientes y técnicos | No existe (se elige con quién entrar) |
| `Cases` | Ciclo de vida del caso: alta, mensajes, notas, escalado, devolución, resolución y cierre. Las dos vistas del caso (técnico y cliente) | `mvp/src/dominio.js` |
| `Escalation` | Clasificador de texto y motor de reglas: propone destino y explica por qué. Aprende de las correcciones | `mvp/src/inteligencia.js`, `mvp/src/panel.js` (reglas) |
| `Knowledge` | Buscador único de artículos, con su fuente y su audiencia | `mvp/src/inteligencia.js` (buscador), `mvp/config/kb.json` |
| `Evidence` | Guardar y servir los adjuntos, aislados y con permisos | `mvp/server.js` (subida y descarga) |
| `Ticketing` | Conector con las herramientas de ticketing: cola con reintentos y un adaptador por herramienta | `mvp/src/ticketing.js` |
| `Channels` | Entrada por WhatsApp y correo: convierte un mensaje en un caso o lo añade al que ya existe | `mvp/server.js` (`/api/canales`) |
| `Realtime` | Avisar a las aplicaciones de los cambios y hacer de señalización de la videollamada | `mvp/src/vivo.js`, `mvp/src/video.js` |
| `Analytics` | Indicadores para el panel, calculados a partir de los eventos | `mvp/src/panel.js` |
| `ItsmSimulator` | Herramientas de ticketing simuladas, solo para desarrollo y demo | `mvp/src/simulador-itsm.js` |
| `ai-assistant` | Asistente de IA (Python). Ver [asistente-ia.md](asistente-ia.md) | No existe |

## Cómo se hablan

- **De las aplicaciones a los servicios:** siempre por el `Gateway`, con HTTP. Los cambios en vivo llegan por `Realtime`.
- **Entre servicios, cuando hace falta la respuesta ya:** HTTP directo. Por ejemplo, `Cases` pregunta a `Escalation` qué destino propone.
- **Entre servicios, cuando basta con enterarse:** eventos por el bus de mensajes. `Cases` publica lo que ocurre (`CaseCreated`, `CaseEscalated`, `EvidenceAttached`…) y `Ticketing`, `Analytics` y `Realtime` reaccionan. Es el bus interno del MVP (`bus` en `mvp/src/datos.js`) convertido en infraestructura.

Los contratos de las API y de los eventos se escriben antes que el código, en `contracts/` (tarea T-005). Son lo que permite que dos sesiones trabajen en un servicio y en la aplicación que lo usa sin esperarse.

## Lo que hay que conservar del MVP

Son las decisiones que hacen que el producto responda al reto. Vienen de `mvp/LEEME-IA.md`.

- **Un caso es un único objeto de principio a fin.** Al escalar cambia de equipo y de nivel; nada se copia ni se pierde.
- **El cliente nunca ve lo interno.** La vista del cliente se filtra en el servidor: sin notas, sin evidencias internas y sin el motivo interno del escalado.
- **Todo es explicable.** Cada propuesta dice qué regla la ha producido y por qué.
- **Las reglas proponen y el técnico decide.** Una corrección se guarda con su motivo y alimenta las reglas.
- **Lo que depende de Integra es configuración**, no código: equipos, catálogo, contratos, clientes, reglas y artículos.
- **Si la herramienta de ticketing se cae, la app sigue.** La cola se vacía sola al volver.

## Estructura del repositorio

```
docs/         arquitectura, convenciones y decisiones
tasks/        tareas y protocolo de trabajo
contracts/    OpenAPI de cada servicio y esquemas de los eventos
frontend/     workspace de Angular
  projects/ui         librería de componentes sobre PrimeNG
  projects/customer   app del cliente (hoy `cliente`; lo renombra T-009)
  projects/technician consola del técnico (hoy `tecnico`; lo renombra T-009)
  projects/panel      panel
services/     una carpeta por servicio, más lo compartido (`Shared`)
infra/        entorno local
data/         datos de ejemplo y configuración inicial
e2e/          pruebas de extremo a extremo de los cuatro flujos
mvp/          referencia funcional (no se amplía)
mockup/       referencia visual
```
