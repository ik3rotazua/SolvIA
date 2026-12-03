# Arquitectura

Cómo se divide el producto en aplicaciones y servicios. El reparto sale de las piezas que ya existen en el MVP; lo que aquí es elección de tecnología está marcado como propuesta en [decisiones.md](decisiones.md).

## Vista general

```
 Aplicaciones (Angular 21)                 Servicios (.NET 10)
 ┌────────────┐ ┌────────────┐ ┌───────┐
 │ App cliente│ │  Consola   │ │ Panel │
 │            │ │  técnico   │ │       │
 └─────┬──────┘ └─────┬──────┘ └───┬───┘
       └──────────────┼────────────┘
                      │ HTTP + tiempo real
                ┌─────▼─────┐
                │  Gateway  │  entrada única, identidad
                └─────┬─────┘
   ┌────────┬─────────┼──────────┬───────────┬────────────┐
┌──▼───┐ ┌──▼─────┐ ┌─▼─────────┐ ┌▼────────┐ ┌▼─────────┐ ┌▼────────┐
│Casos │ │Escalado│ │Conocimiento│ │Evidencias│ │Tiempo real│ │Identidad│
└──┬───┘ └────────┘ └───────────┘ └─────────┘ └──────────┘ └─────────┘
   │ eventos (bus de mensajes)
   ├──────────────┬─────────────┐
┌──▼──────┐ ┌─────▼────┐ ┌──────▼─────┐      ┌──────────────┐
│Ticketing│ │ Analítica│ │ Tiempo real│      │ Asistente IA │ (Python, más adelante)
└──┬──────┘ └──────────┘ └────────────┘      └──────────────┘
   │ API de cada herramienta
 Jira · ServiceNow · EKTNET            Canales ──► Casos   (WhatsApp, correo)
```

## Aplicaciones

Las tres viven en el mismo workspace de Angular y comparten la librería `ui`. Detalle en [frontend.md](frontend.md).

| Aplicación | Para quién | Qué hace | En el MVP |
| --- | --- | --- | --- |
| `cliente` | Clientes de Servicios Gestionados | Abrir casos por varios canales, adjuntar evidencias, consultar la ayuda y seguir el caso | `mvp/public/cliente/` |
| `tecnico` | CAU y equipos especialistas | Cola, historial, base de conocimiento, escalado, devolución al CAU y videoasistencia | `mvp/public/tecnico/` |
| `panel` | Dirección y responsables | Indicadores, reglas de escalado con simulador y estado de la integración | `mvp/public/panel/` |

## Servicios

Cada servicio es dueño de sus datos: ningún otro lee su base de datos. Detalle en [backend.md](backend.md).

| Servicio | Responsabilidad | En el MVP |
| --- | --- | --- |
| `Gateway` | Entrada única para las aplicaciones: enruta, valida la identidad y aplica límites | `mvp/server.js` (rutas) |
| `Identidad` | Quién entra y con qué permisos: clientes y técnicos | No existe (se elige con quién entrar) |
| `Casos` | Ciclo de vida del caso: alta, mensajes, notas, escalado, devolución, resolución y cierre. Las dos vistas del caso (técnico y cliente) | `mvp/src/dominio.js` |
| `Escalado` | Clasificador de texto y motor de reglas: propone destino y explica por qué. Aprende de las correcciones | `mvp/src/inteligencia.js`, `mvp/src/panel.js` (reglas) |
| `Conocimiento` | Buscador único de artículos, con su fuente y su audiencia | `mvp/src/inteligencia.js` (buscador), `mvp/config/kb.json` |
| `Evidencias` | Guardar y servir los adjuntos, aislados y con permisos | `mvp/server.js` (subida y descarga) |
| `Ticketing` | Conector con las herramientas de ticketing: cola con reintentos y un adaptador por herramienta | `mvp/src/ticketing.js` |
| `Canales` | Entrada por WhatsApp y correo: convierte un mensaje en un caso o lo añade al que ya existe | `mvp/server.js` (`/api/canales`) |
| `TiempoReal` | Avisar a las aplicaciones de los cambios y hacer de señalización de la videollamada | `mvp/src/vivo.js`, `mvp/src/video.js` |
| `Analitica` | Indicadores para el panel, calculados a partir de los eventos | `mvp/src/panel.js` |
| `SimuladorItsm` | Herramientas de ticketing simuladas, solo para desarrollo y demo | `mvp/src/simulador-itsm.js` |
| `asistente-ia` | Asistente de IA (Python). Ver [asistente-ia.md](asistente-ia.md) | No existe |

## Cómo se hablan

- **De las aplicaciones a los servicios:** siempre por el `Gateway`, con HTTP. Los cambios en vivo llegan por `TiempoReal`.
- **Entre servicios, cuando hace falta la respuesta ya:** HTTP directo. Por ejemplo, `Casos` pregunta a `Escalado` qué destino propone.
- **Entre servicios, cuando basta con enterarse:** eventos por el bus de mensajes. `Casos` publica lo que ocurre (`CasoCreado`, `CasoEscalado`, `EvidenciaAdjuntada`…) y `Ticketing`, `Analitica` y `TiempoReal` reaccionan. Es el bus interno del MVP (`bus` en `mvp/src/datos.js`) convertido en infraestructura.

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
  projects/cliente    app del cliente
  projects/tecnico    consola del técnico
  projects/panel      panel
services/     una carpeta por servicio, más lo compartido
infra/        entorno local
datos/        datos de ejemplo y configuración inicial
e2e/          pruebas de extremo a extremo de los cuatro flujos
mvp/          referencia funcional (no se amplía)
mockup/       referencia visual
```
