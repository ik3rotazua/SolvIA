---
id: T-003
titulo: Solución de .NET 10 y plantilla de servicio
estado: hecha
area: bases
depende_de: []
rutas:
  - services/** (la solución, los ficheros `Directory.*`, `Shared/` y un proyecto mínimo por servicio)
  - docs/backend.md
rama: tarea/T-003-solucion-dotnet
---

# T-003 · Solución de .NET 10 y plantilla de servicio

## Objetivo

Crear en `services/` la solución de .NET 10 con todos los servicios ya registrados, cada uno con un proyecto mínimo que arranca. Después de esta tarea, nadie más debería tener que tocar la solución ni los ficheros `Directory.*`.

## Alcance

- Solución con `Directory.Build.props` y `Directory.Packages.props`: versión de .NET, avisos como errores, analizadores y versiones de paquetes en un solo sitio.
- Proyecto `SolvIA.Shared`: forma común de los errores de API, sobre de los eventos, lectura de la identidad que llega del `Gateway`, registros y trazas, y `/health`.
- Un proyecto mínimo por servicio (`Gateway`, `Identity`, `Cases`, `Escalation`, `Knowledge`, `Evidence`, `Ticketing`, `Channels`, `Realtime`, `Analytics`, `ItsmSimulator`), con su proyecto de pruebas y un `README.md` de una línea.
- Puerto local fijo para cada servicio, anotado en `services/README.md`.
- Anotar en `docs/backend.md` lo que se haya decidido al hacerlo.

Fuera de alcance:

- La lógica de cada servicio (T-010 a T-020).
- Bases de datos y bus en marcha (T-004).
- El servicio de Python (T-040).

## Referencia en el MVP

- `mvp/server.js` y `mvp/src/`: las piezas que se separan.

## Hecho cuando

- [x] `dotnet build` y `dotnet test` pasan en toda la solución.
- [x] Cada servicio arranca en su puerto y responde a `/health`.
- [x] `services/README.md` explica la estructura, los puertos y cómo añadir un servicio.

## Necesita de otros

- **`tasks/README.md`**: añadir la subtarea [T-003.1](T-003.1-adaptador-bus.md) a la tabla de la fase 0. La he creado en esta rama, como manda el protocolo, pero la tabla no está entre mis rutas.
- **T-005 (contratos)**: recoger en `contracts/` la forma de los errores, las cabeceras de la identidad y el sobre de los eventos que ha fijado `SolvIA.Shared`, o pedir que se cambien. Están descritos en `services/README.md`.
- **T-020 (`Gateway`)**: tiene que borrar las cabeceras `X-Solvia-*` de lo que llega de fuera y escribirlas él. Los servicios se fían de ellas.
- **T-004 (entorno local)**: los puertos 5100 a 5110 están en `launchSettings.json`, que solo lee `dotnet run`. En contenedores el puerto se fija con `ASPNETCORE_URLS`.
- **Decisión pendiente de confirmar**: el bus de mensajes, antes de empezar T-003.1.

## Notas

- La tarea empezó con los nombres en español y a mitad cambió la convención: código en inglés y sin comentarios, y servicios, carpetas, proyectos, eventos y rutas también en inglés. Todo lo entregado sigue ya el glosario de `docs/convenciones.md`. En `services/` no queda ningún nombre antiguo en el código; las únicas palabras en español están en los `README.md` y en los mensajes de error para la persona (`detail`), que son texto de interfaz.
- Formato de la solución: `.slnx`, el que crea por defecto `dotnet new sln` en el SDK 10.
- Los proyectos se llaman `SolvIA.<Servicio>` y `SolvIA.<Servicio>.Tests`; el ensamblado y el espacio de nombres salen del nombre del proyecto. `docs/backend.md` hablaba de `Casos.Api`, `Casos.Dominio` y `Casos.Datos`: queda como `SolvIA.Cases`, `SolvIA.Cases.Domain` y `SolvIA.Cases.Data`, y cada servicio empieza solo con el primero.
- xUnit 3 (4.0.3) usa Microsoft.Testing.Platform y el SDK de .NET 10 ya no deja ejecutarlo con VSTest: `dotnet test` fallaba con ese mensaje. Por eso `global.json` fija el ejecutor nuevo y no hacen falta `Microsoft.NET.Test.Sdk` ni `xunit.runner.visualstudio`. Consecuencia: `dotnet test` usa `--project` y `--solution`.
- En NuGet lo último ya es .NET 11. Los paquetes de Microsoft y Npgsql están fijados a la última 10.0.x a propósito.
- Los proyectos acabados en `.Tests` reciben los paquetes de pruebas desde `Directory.Build.props`; su `.csproj` solo lleva la referencia a lo que prueba.
- `Directory.Packages.props` tiene un grupo de versiones reservadas para los servicios, para que sus tareas no lo editen. He comprobado que restauran juntas en un proyecto aparte; nada más.
- CA1716 está apagada porque `Shared`, el nombre canónico, es palabra reservada en Visual Basic. CA1710 obliga a que la excepción se llame `ApiException` y no `ApiError`.
- Para comprobar al compilar los `using` que sobran (IDE0005) hay que generar el fichero de documentación XML; está activado con CS1591 apagado.
- Añadir un proyecto a un servicio sí toca `SolvIA.slnx`: una línea dentro del bloque de ese servicio. No he encontrado forma de evitarlo sin crear de antemano proyectos vacíos, que serían código basura.
- Propuestas sin confirmar: dónde aparece cada una está en `docs/backend.md`, sección «Dónde se han usado las propuestas sin confirmar». Ningún proyecto usa PostgreSQL, RabbitMQ, YARP ni SignalR. El inicio de sesión no se ha decidido: `SolvIA.Shared` solo lee cabeceras.
- La forma de los errores, las cabeceras, los valores de rol (`customer`, `technician`) y el sobre de los eventos los he fijado yo porque eran el alcance de `Shared`, pero son contrato: T-005 puede cambiarlos y cada uno está en un solo sitio.
- El publicador de eventos es en memoria y simulado. El adaptador del bus real es la subtarea T-003.1.

## Resultado

Hecho:

- `services/SolvIA.slnx` con 24 proyectos: `SolvIA.Shared` y los once servicios, cada uno con su proyecto de pruebas.
- `global.json`, `Directory.Build.props`, `Directory.Packages.props`, `.editorconfig` y `.gitignore` en `services/`.
- `SolvIA.Shared`: `ServiceDefaults`, `Errors`, `Identity`, `Events`, `Observability` y `Health`, con 45 pruebas.
- Cada servicio: `Program.cs` mínimo, puerto fijo, `README.md` de una línea y una prueba que lo arranca en memoria y pide `/health`.
- `services/README.md` y `docs/backend.md`.
- Subtarea `T-003.1`.

Comprobado, desde `services/` y tras borrar `bin` y `obj`:

- `dotnet build`: 0 avisos, 0 errores.
- `dotnet test`: 56 pruebas, 56 correctas, en los 12 proyectos de pruebas.
- Los once servicios arrancados a la vez con `dotnet run --project <Servicio>/src/SolvIA.<Servicio>` y `GET /health` en su puerto: los once responden 200 con su nombre y `"status":"ok"`. Puertos 5100 (`Gateway`) a 5110 (`ItsmSimulator`), en el orden de la tabla de `services/README.md`.
- Además: `/openapi/v1.json` responde en desarrollo y da 404 fuera; una ruta que no existe devuelve el error con la forma común; fuera de desarrollo los registros salen en JSON.
- Al acabar no quedaba ningún proceso de los servicios ni ningún puerto del 5100 al 5119 a la escucha.

No hecho o no comprobado:

- No se ha exportado ninguna traza a un colector OTLP: no hay ninguno en local. Está comprobado que la traza existe, lleva el caso y lee el equipaje que llega; no que llegue a un colector.
- No se ha probado la propagación del caso entre dos servicios reales con una llamada HTTP: todavía ningún servicio llama a otro. Está probado cada extremo por separado.
- Los paquetes reservados solo se han restaurado, no usado.
- No se ha probado en Linux ni en contenedor.
- Las recetas «Añadir un servicio» y «Añadir un proyecto a un servicio» de `services/README.md` no se han ejecutado tal cual: los once servicios se generaron con un guion que hace lo mismo que la primera, y la segunda no se ha probado.

Cómo se prueba: desde `services/`, `dotnet build`, `dotnet test` y `dotnet run --project Cases/src/SolvIA.Cases` con `curl http://localhost:5102/health`.
