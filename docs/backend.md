# Backend

Microservicios en .NET 10. Se admite otro lenguaje cuando el servicio lo pide; el asistente de IA irá en Python.

Cómo se usa lo que hay en `services/` (órdenes, puertos, `SolvIA.Shared`, cómo añadir un servicio) está en [services/README.md](../services/README.md). Aquí están la forma general, las reglas y lo que se ha decidido.

## Estructura

```
services/
  SolvIA.slnx                    solución con todos los proyectos
  global.json                    versión del SDK y ejecutor de pruebas
  Directory.Build.props          versión de .NET, avisos como errores, análisis
  Directory.Packages.props       versiones de los paquetes, en un solo sitio
  Shared/                        lo común: eventos, errores, identidad, observabilidad, salud
  Gateway/  Identity/  Cases/  Escalation/  Knowledge/  Evidence/
  Ticketing/  Channels/  Realtime/  Analytics/  ItsmSimulator/
  ai-assistant/                  Python (más adelante)
```

La solución tiene **todos los servicios ya registrados**, cada uno con un proyecto mínimo que arranca en su puerto y responde a `/health`. Así las tareas de cada servicio trabajan solo dentro de su carpeta y nadie más toca los ficheros `Directory.*`. La única excepción es añadir un proyecto a un servicio, que es una línea en `SolvIA.slnx` dentro del bloque de ese servicio.

## Forma de un servicio

```
Cases/
  src/SolvIA.Cases/            entrada HTTP, configuración y arranque
  src/SolvIA.Cases.Domain/     reglas del negocio, sin dependencias de infraestructura
  src/SolvIA.Cases.Data/       persistencia y mensajería
  tests/SolvIA.Cases.Tests/    pruebas del dominio y de la API
  README.md                    qué hace, cómo se arranca, qué publica y qué consume
```

Todos los servicios empiezan con un solo proyecto, `SolvIA.<Servicio>`, y su proyecto de pruebas. `Domain` y `Data` se añaden cuando hay algo que separar; un servicio pequeño (`Channels`, `ItsmSimulator`) puede quedarse en uno. Las capas no son un fin.

## Reglas

- **Cada servicio es dueño de sus datos.** Nadie lee la base de datos de otro: se pide por su API o se escucha su evento.
- **El contrato va primero.** La API y los eventos de un servicio están en `contracts/` antes de escribirlo. Cambiar un contrato es un cambio en `contracts/`, con su propia tarea si afecta a otros.
- **El dominio no conoce la herramienta de ticketing.** `Cases` publica eventos; `Ticketing` decide qué hacer con ellos. Igual que en el MVP.
- **La vista del cliente se construye en el servidor.** `Cases` devuelve dos formas del mismo caso según quién pregunta. Ninguna aplicación filtra por su cuenta lo que el cliente no debe ver.
- **La configuración de Integra no va en el código:** equipos, catálogo, contratos, clientes, reglas y artículos se cargan como datos (`datos/`, tarea T-008).
- **Todo servicio expone** `/health`, trazas y registros con el identificador del caso, para poder seguir un caso de un servicio a otro.
- **Todo servicio arranca con `SolvIA.Shared`** (`AddServiceDefaults` y `UseServiceDefaults`), que es quien da lo anterior y la forma común de los errores.

## Comunicación

| Para qué | Cómo |
| --- | --- |
| Aplicación → servicio | HTTP por el `Gateway` |
| Servicio → servicio, con respuesta inmediata | HTTP directo, con reintentos y tiempo máximo |
| Servicio → servicio, para avisar de algo que ha pasado | Evento en el bus de mensajes |
| Servidor → aplicación | `Realtime` |

Los eventos que publica `Cases` son la columna del sistema. Borrador de la lista, a cerrar en T-005 a partir de los tipos de evento de `mvp/src/dominio.js`: `CaseCreated`, `MessageAdded`, `NoteAdded`, `EvidenceAttached`, `CaseTaken`, `CaseReclassified`, `ArticleReviewed`, `CaseEscalated` (también para la devolución al CAU), `CaseResolved`, `CaseReopened`, `CaseClosed`, `VideoAssistanceRegistered`.

## Tecnología propuesta

Lo que sigue son propuestas; lo decidido y lo abierto está en [decisiones.md](decisiones.md).

| Pieza | Propuesta |
| --- | --- |
| API | ASP.NET Core con API mínimas y OpenAPI |
| Datos | PostgreSQL, una base de datos por servicio |
| Bus de mensajes | RabbitMQ |
| Gateway | YARP |
| Tiempo real | SignalR |
| Entorno local | Docker Compose (alternativa: .NET Aspire) |
| Pruebas | xUnit, con contenedores para las de integración |

## Decidido al montar la solución (T-003)

Son elecciones técnicas hechas al crear `services/`. Todas se cambian en un solo sitio, que se indica.

| Tema | Elección | Dónde se cambia |
| --- | --- | --- |
| Formato de la solución | `.slnx`, el formato XML que el SDK de .NET 10 crea por defecto | `services/SolvIA.slnx` |
| SDK | Cualquier 10.0.x | `services/global.json` |
| Nombres | Carpeta `<Servicio>`; proyecto, ensamblado y espacio de nombres `SolvIA.<Servicio>`; pruebas `SolvIA.<Servicio>.Tests` | Nombre de cada proyecto |
| Calidad | Avisos como errores, analizadores del SDK en `latest-recommended` y estilo comprobado al compilar. Sin analizadores de terceros | `Directory.Build.props`, `.editorconfig` |
| Paquetes | Gestión central de versiones, con las dependencias transitivas fijadas | `Directory.Packages.props` |
| Pruebas | xUnit 3 sobre Microsoft.Testing.Platform. Es lo que pide xUnit 3 con el SDK de .NET 10, que ya no admite VSTest para estos proyectos; por eso `dotnet test` usa `--project` y `--solution` | `global.json`, `Directory.Build.props` |
| Proyectos de pruebas | Por convención: todo proyecto acabado en `.Tests` recibe los paquetes de pruebas | `Directory.Build.props` |
| Puertos locales | 5100 a 5110, uno fijo por servicio, solo HTTP | `Properties/launchSettings.json` de cada servicio |
| Errores de API | `application/problem+json` (RFC 9457) con `code`, `traceId` y `errors`. El mensaje para la persona va en `detail`, en español | `SolvIA.Shared/Errors` |
| Identidad | Los servicios no validan credenciales: leen las cabeceras `X-Solvia-*` que escribe el `Gateway`. Roles `customer` y `technician` | `SolvIA.Shared/Identity` |
| Sobre de los eventos | `id`, `type`, `version`, `occurredAt`, `source`, `caseId`, `traceParent`, `actor` y `data`, en JSON camelCase | `SolvIA.Shared/Events` |
| Publicación de eventos | Detrás de `IEventPublisher`. Solo existe un publicador en memoria, simulado | `SolvIA.Shared/Events`; el real, en T-003.1 |
| Salud | `GET /health` sobre las comprobaciones de salud de ASP.NET Core: 200 o 503, con `service`, `version`, `status` y `checks` | `SolvIA.Shared/Health` |
| Registros | Consola: JSON por línea, o texto en desarrollo. Con traza, servicio y caso | `SolvIA.Shared/Observability` |
| Trazas | OpenTelemetry con W3C Trace Context. Se exportan por OTLP solo si se define `OTEL_EXPORTER_OTLP_ENDPOINT` | `SolvIA.Shared/Observability` |
| Identificador del caso | Parámetro de ruta `{caseId}`, cabecera `X-Solvia-Case-Id` o equipaje `case.id` de la traza | `SolvIA.Shared/Observability` |
| OpenAPI | Cada servicio publica la suya en `/openapi/v1.json`, solo en desarrollo. El contrato de `contracts/` sigue mandando | `SolvIA.Shared/ServiceDefaults.cs` |

La forma de los errores, las cabeceras de la identidad y el sobre de los eventos son también contrato: T-005 los recoge en `contracts/` o pide cambiarlos. Hasta entonces valen estos.

### Dónde se han usado las propuestas sin confirmar

Las propuestas de [decisiones.md](decisiones.md) no están atadas en el código. Si alguna cambia, esto es todo lo que hay que tocar de lo hecho en T-003:

| Propuesta | Dónde aparece |
| --- | --- |
| Espacio de nombres `SolvIA.<Servicio>` | Nombres de los proyectos y líneas `namespace` y `using` |
| PostgreSQL | Tres versiones reservadas en `Directory.Packages.props` (`Npgsql`, `Npgsql.EntityFrameworkCore.PostgreSQL`, `Microsoft.EntityFrameworkCore.Design`) y una de `Testcontainers.PostgreSql`. Ningún proyecto las usa |
| RabbitMQ | Versiones reservadas de `RabbitMQ.Client` y `Testcontainers.RabbitMq`. Ningún proyecto las usa: los servicios publican por `IEventPublisher` |
| YARP | Versión reservada de `Yarp.ReverseProxy`. `SolvIA.Gateway` todavía no la usa |
| SignalR | Versión reservada de `Microsoft.AspNetCore.SignalR.Client`, para pruebas. `SolvIA.Realtime` todavía no usa SignalR |
| Reparto en servicios | Las once carpetas, sus entradas en `SolvIA.slnx` y la tabla de puertos |

El inicio de sesión sigue abierto y no se ha tomado: `SolvIA.Shared` solo lee quién llega, no decide cómo se autentica.

## Servicios en otros lenguajes

Un servicio que no sea .NET cumple lo mismo que los demás: carpeta propia en `services/`, contrato en `contracts/`, `/health`, mismo bus, mismo formato de registros y arranque desde `infra/`. No comparte código con los de .NET: se entiende con ellos por contrato.
