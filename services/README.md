# Servicios

Los microservicios de solvIA en .NET 10. Una solución, `SolvIA.slnx`, con el proyecto común `SolvIA.Shared` y un proyecto por servicio, cada uno con sus pruebas.

El código va en inglés y sin comentarios ([convenciones](../docs/convenciones.md)); lo que necesita explicación está en este documento. Lo que se decidió al montar la solución, y por qué, está en [docs/backend.md](../docs/backend.md).

## Requisitos y órdenes

SDK de .NET 10 (`global.json` admite cualquier 10.0.x). Todas las órdenes se lanzan desde `services/`.

| Para | Orden |
| --- | --- |
| Compilar todo | `dotnet build` |
| Pasar todas las pruebas | `dotnet test` |
| Pasar las pruebas de un servicio | `dotnet test --project Cases/tests/SolvIA.Cases.Tests` |
| Arrancar un servicio | `dotnet run --project Cases/src/SolvIA.Cases` |
| Comprobar que responde | `curl http://localhost:5102/health` |

Las pruebas corren sobre Microsoft.Testing.Platform (lo fija `global.json`), así que `dotnet test` usa su sintaxis nueva: `--project` y `--solution` en lugar de una ruta suelta.

## Estructura

```
services/
  SolvIA.slnx                 todos los proyectos
  global.json                 versión del SDK y ejecutor de pruebas
  Directory.Build.props       lo común a todos los proyectos
  Directory.Packages.props    versiones de todos los paquetes de NuGet
  .editorconfig               estilo y severidad de los analizadores
  .gitignore
  Shared/
    src/SolvIA.Shared/            lo que todos los servicios hacen igual
    tests/SolvIA.Shared.Tests/
  Cases/                          igual para cada servicio
    src/SolvIA.Cases/             API, arranque y, mientras quepa, todo lo demás
    tests/SolvIA.Cases.Tests/
    README.md
```

Cada servicio arranca con un solo proyecto. Cuando hay algo que separar, se añaden `SolvIA.<Servicio>.Domain` (reglas, sin infraestructura) y `SolvIA.<Servicio>.Data` (persistencia y mensajería) junto al primero.

## Servicios y puertos

El puerto local es fijo y está en `Properties/launchSettings.json` de cada servicio; es el que usa `dotnet run`. Solo HTTP: en local no hace falta certificado.

| Servicio | Proyecto | Puerto | Qué hace |
| --- | --- | --- | --- |
| `Gateway` | `SolvIA.Gateway` | 5100 | Entrada única de las aplicaciones |
| `Identity` | `SolvIA.Identity` | 5101 | Quién entra y con qué permisos |
| `Cases` | `SolvIA.Cases` | 5102 | Ciclo de vida del caso y sus dos vistas |
| `Escalation` | `SolvIA.Escalation` | 5103 | Clasificador y motor de reglas |
| `Knowledge` | `SolvIA.Knowledge` | 5104 | Buscador de artículos |
| `Evidence` | `SolvIA.Evidence` | 5105 | Adjuntos de los casos |
| `Ticketing` | `SolvIA.Ticketing` | 5106 | Conector con las herramientas de ticketing |
| `Channels` | `SolvIA.Channels` | 5107 | Entrada por WhatsApp y correo |
| `Realtime` | `SolvIA.Realtime` | 5108 | Avisos en vivo y señalización de la videollamada |
| `Analytics` | `SolvIA.Analytics` | 5109 | Indicadores del panel |
| `ItsmSimulator` | `SolvIA.ItsmSimulator` | 5110 | Herramientas de ticketing simuladas |

Los puertos 5111 a 5119 quedan libres para servicios nuevos.

## Lo común a todos los proyectos

`Directory.Build.props` se aplica solo a todo lo que hay bajo `services/`. Ningún `.csproj` repite nada de esto:

- .NET 10, tipos anulables e `ImplicitUsings`.
- Los avisos son errores. Los analizadores son los del SDK en el nivel `latest-recommended`, y el estilo de `.editorconfig` se comprueba al compilar, incluidos los `using` que sobran. Para esto último el compilador exige generar el fichero de documentación XML; por eso está activado aunque el código no lleve comentarios, con el aviso CS1591 apagado.
- Los avisos de vulnerabilidades de NuGet (NU1901 a NU1904) se ven pero no rompen la compilación: aparecen cuando se publica un aviso, no cuando alguien cambia el código.
- El ensamblado y el espacio de nombres raíz salen del nombre del proyecto: `SolvIA.Cases`.
- **Todo proyecto cuyo nombre acaba en `.Tests` es un proyecto de pruebas de xUnit.** Recibe solo `xunit.v3`, `Microsoft.AspNetCore.Mvc.Testing` y el `using Xunit`. Su `.csproj` solo tiene la referencia a lo que prueba.

En `.editorconfig` hay cuatro reglas apagadas a propósito: CA2007 (`ConfigureAwait`, que no aplica a una aplicación ASP.NET Core), CA1716 (se queja de que `Shared` es palabra reservada en Visual Basic) y, solo en las pruebas, CA1707 (guiones bajos en los nombres) y CA1848 (delegados de `LoggerMessage`).

`Directory.Packages.props` tiene la versión de cada paquete (gestión central de paquetes); los proyectos ponen `<PackageReference Include="…" />` sin versión. Tiene tres grupos: lo que usa `SolvIA.Shared`, lo que usan las pruebas y un grupo **reservado para los servicios**, con los paquetes que previsiblemente necesitarán (PostgreSQL, RabbitMQ, YARP, cliente de SignalR, HTTP con reintentos y contenedores para pruebas). Una versión declarada que ningún proyecto usa no se descarga ni cuesta nada, y evita que cada tarea de servicio tenga que editar este fichero.

## `SolvIA.Shared`

Un servicio lo usa con dos líneas en `Program.cs`:

```csharp
builder.AddServiceDefaults("Cases");
app.UseServiceDefaults();
```

Con eso tiene `/health`, los errores con la forma común, registros y trazas con el identificador del caso, los enumerados como texto en el JSON y, en desarrollo, su descripción OpenAPI en `/openapi/v1.json`. `UseServiceDefaults` va antes de declarar las rutas del servicio.

### Salud (`Health/`)

`GET /health` responde 200 si el servicio puede atender y 503 si no:

```json
{ "service": "Cases", "version": "1.0.0.0", "status": "ok", "checks": [] }
```

`status` es `ok`, `degraded` o `down`. Un servicio añade sus comprobaciones (la base de datos, el bus) con `builder.Services.AddHealthChecks().AddCheck(…)` y salen solas en `checks`. `/health` no pide identidad.

### Errores (`Errors/`)

Todas las API responden los errores como `application/problem+json` (RFC 9457) con tres campos propios:

```json
{
  "status": 409,
  "title": "Conflict",
  "detail": "El caso ya está cerrado.",
  "code": "case_closed",
  "traceId": "0af7651916cd43dd8448eb211c80319c",
  "errors": { "subject": ["El asunto es obligatorio."] }
}
```

- `code`: código estable para el programa que llama. Los comunes están en `ErrorCodes` (`invalid_request`, `unauthenticated`, `forbidden`, `not_found`, `conflict`, `payload_too_large`, `too_many_requests`, `internal_error`, `unavailable`); un servicio puede añadir los suyos.
- `traceId`: identificador de la traza, para buscar la petición en los registros.
- `errors`: solo cuando falla lo enviado; errores por campo.
- `detail`: el mensaje para la persona, en español.

Para devolver un error se lanza `ApiException` desde cualquier punto (`throw ApiException.NotFound("No existe ese caso.")`, o `new ApiException(409, "case_closed", "…")`). Una excepción que no sea `ApiException` sale como 500 con `internal_error` y sin ningún detalle interno, también en desarrollo; el detalle queda en los registros. Las respuestas de error sin cuerpo, como el 404 de una ruta que no existe, salen con la misma forma.

### Identidad (`Identity/`)

Los servicios no validan credenciales: leen quién hace la petición de las cabeceras que escribe el `Gateway`. El `Gateway` tiene que borrar estas cabeceras de lo que llega de fuera y escribirlas él, y ningún servicio debe ser accesible sin pasar por él. Cómo se inicia sesión sigue siendo una decisión abierta y aquí no se ha tomado.

| Cabecera | Contenido |
| --- | --- |
| `X-Solvia-Role` | `customer` o `technician` |
| `X-Solvia-User-Id` | Identificador del contacto o del técnico |
| `X-Solvia-User-Name` | Nombre para mostrar, codificado como en una URL (UTF-8 con `%`). Opcional |
| `X-Solvia-Customer-Id` | Empresa cliente del contacto. Solo se lee si el rol es `customer` |
| `X-Solvia-Team` | Equipo del técnico. Solo se lee si el rol es `technician` |

Sin rol conocido o sin identificador no hay identidad.

- `httpContext.GetGatewayIdentity()` devuelve la identidad o `null`.
- `httpContext.GetRequiredGatewayIdentity()` la devuelve o responde 401.
- `.RequireIdentity()` sobre una ruta o un grupo responde 401 a quien no la trae.
- `.RequireRole(Role.Technician)` responde además 403 a quien entra con otro rol.

Los nombres de las cabeceras están solo en `GatewayIdentityHeaders`.

### Eventos (`Events/`)

`EventEnvelope<TData>` es el sobre común de todos los eventos del bus:

```json
{
  "id": "019ae2f4-6b7e-7c53-9d0e-3a1f5c2b7e44",
  "type": "CaseEscalated",
  "version": 1,
  "occurredAt": "2026-12-03T10:30:00+00:00",
  "source": "Cases",
  "caseId": "C-1042",
  "traceParent": "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01",
  "actor": { "role": "technician", "id": "tec-3", "name": "Ane" },
  "data": { "targetTeam": "networks", "level": 2 }
}
```

- `id`: único por evento (UUID versión 7). Quien consume lo usa para no procesar dos veces el mismo.
- `version`: versión del esquema de `data`.
- `traceParent`: la traza en la que se publicó, para enlazar con ella lo que haga quien consume.
- `actor`: quién lo provocó. `EventActor.From(identity)` para una persona y `EventActor.System("Cases")` para lo que hace un servicio por su cuenta. No va si no hay.
- JSON en camelCase, enumerados como texto y sin campos nulos: `EventEnvelope.JsonOptions`.

`EventEnvelope.Create(…)` rellena identificador, hora y traza. `EventEnvelope.Read(json)` lee el sobre dejando `data` sin interpretar, para decidir por `type` qué hacer; `Deserialize<TData>` lo lee entero.

Un servicio publica por `IEventPublisher` y no conoce el bus. **Hoy solo existe `InMemoryEventPublisher`, que es simulado:** guarda los eventos en la memoria del proceso y no los recibe ningún otro servicio. Sirve para las pruebas y para desarrollar un servicio antes de que haya bus; se registra a propósito con `builder.Services.AddInMemoryEventPublisher()`. El adaptador del bus real y la forma de consumir eventos son la subtarea [T-003.1](../tasks/T-003.1-adaptador-bus.md).

### Registros y trazas (`Observability/`)

- **Registros** por la consola. Fuera de desarrollo, una línea de JSON por registro; en desarrollo, texto de una línea. Se fuerza con la clave de configuración `Observability:LogFormat` (`json` o `text`). Cada registro lleva el identificador de la traza y, dentro de una petición, `Service` y, si la petición es de un caso, `CaseId`.
- **Trazas** con OpenTelemetry y W3C Trace Context: peticiones entrantes (menos `/health`), llamadas HTTP salientes y cualquier `ActivitySource` propia cuyo nombre empiece por `SolvIA.`. Solo se exportan, por OTLP, si está definida `OTEL_EXPORTER_OTLP_ENDPOINT`; si no, la traza existe y se propaga de un servicio a otro pero no se envía a ningún sitio.
- **El caso** de una petición se reconoce, por este orden, por el parámetro de ruta `{caseId}`, por la cabecera `X-Solvia-Case-Id` o por la entrada `case.id` del equipaje de la traza que llega. Queda como etiqueta `case.id` de la traza y en su equipaje, que viaja solo en las llamadas HTTP a otros servicios. Para marcar el caso fuera de eso (al consumir un evento, o cuando el identificador viene en el cuerpo) está `CaseContext.Begin(logger, caseId)`.

Para que el caso salga solo en los registros, la ruta tiene que llamar al parámetro `caseId`: `/cases/{caseId}/notes`.

## Pruebas

xUnit 3 sobre Microsoft.Testing.Platform. La prueba que trae cada servicio arranca el servicio entero en memoria con `WebApplicationFactory<Program>` y pide `/health`; es el punto de partida para las pruebas de su API. Las pruebas de integración con base de datos o bus usan Testcontainers, que ya tiene versión reservada.

## Añadir un proyecto a un servicio

Es lo único por lo que una tarea de servicio toca algo fuera de su carpeta: una línea en `SolvIA.slnx`, dentro del bloque de su servicio.

```powershell
dotnet new classlib -n SolvIA.Cases.Domain -o Cases/src/SolvIA.Cases.Domain
dotnet sln add Cases/src/SolvIA.Cases.Domain
```

Después se borra el `Class1.cs` de la plantilla y se deja el `.csproj` sin `TargetFramework`, `Nullable` ni `ImplicitUsings`: ya vienen de `Directory.Build.props`.

## Añadir un servicio

1. Elige nombre en PascalCase y en inglés, y el siguiente puerto libre (5111 en adelante).
2. Copia la carpeta de un servicio que siga siendo mínimo, o créala con la misma forma: `src/SolvIA.<Servicio>/` con `SolvIA.<Servicio>.csproj` (SDK `Microsoft.NET.Sdk.Web` y la referencia a `SolvIA.Shared`), `Program.cs`, `appsettings.json` y `Properties/launchSettings.json`; y `tests/SolvIA.<Servicio>.Tests/` con su `.csproj` y `HealthTests.cs`.
3. Cambia el nombre en `AddServiceDefaults("<Servicio>")`, en el perfil y el puerto de `launchSettings.json`, en el espacio de nombres y la comprobación de `HealthTests.cs` y en las rutas de las referencias.
4. Regístralo en la solución: `dotnet sln add <Servicio>/src/SolvIA.<Servicio> <Servicio>/tests/SolvIA.<Servicio>.Tests`.
5. Escribe su `README.md` y añade su fila a la tabla de puertos de este documento.
6. Comprueba: `dotnet build`, `dotnet test` y `dotnet run --project <Servicio>/src/SolvIA.<Servicio>` con `curl http://localhost:<puerto>/health`.

Si necesita un paquete que no está en `Directory.Packages.props`, se añade allí su versión.

Un servicio en otro lenguaje va en su carpeta en kebab-case (`ai-assistant`), no entra en la solución y no usa `SolvIA.Shared`: cumple lo mismo por contrato (`/health`, la forma de los errores, las cabeceras, el sobre de los eventos y el formato de los registros descritos aquí).
