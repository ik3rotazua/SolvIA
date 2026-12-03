---
id: T-003
titulo: Solución de .NET 10 y plantilla de servicio
estado: pendiente
area: bases
depende_de: []
rutas:
  - services/** (la solución, los ficheros `Directory.*`, `Compartido/` y un proyecto mínimo por servicio)
  - docs/backend.md
rama: tarea/T-003-solucion-dotnet
---

# T-003 · Solución de .NET 10 y plantilla de servicio

## Objetivo

Crear en `services/` la solución de .NET 10 con todos los servicios ya registrados, cada uno con un proyecto mínimo que arranca. Después de esta tarea, nadie más debería tener que tocar la solución ni los ficheros `Directory.*`.

## Alcance

- Solución con `Directory.Build.props` y `Directory.Packages.props`: versión de .NET, avisos como errores, analizadores y versiones de paquetes en un solo sitio.
- Proyecto `Compartido`: forma común de los errores de API, sobre de los eventos, lectura de la identidad que llega del `Gateway`, registros y trazas, y `/salud`.
- Un proyecto mínimo por servicio (`Gateway`, `Identidad`, `Casos`, `Escalado`, `Conocimiento`, `Evidencias`, `Ticketing`, `Canales`, `TiempoReal`, `Analitica`, `SimuladorItsm`), con su proyecto de pruebas y un `README.md` de una línea.
- Puerto local fijo para cada servicio, anotado en `services/README.md`.
- Anotar en `docs/backend.md` lo que se haya decidido al hacerlo.

Fuera de alcance:

- La lógica de cada servicio (T-010 a T-020).
- Bases de datos y bus en marcha (T-004).
- El servicio de Python (T-040).

## Referencia en el MVP

- `mvp/server.js` y `mvp/src/`: las piezas que se separan.

## Hecho cuando

- [ ] `dotnet build` y `dotnet test` pasan en toda la solución.
- [ ] Cada servicio arranca en su puerto y responde a `/salud`.
- [ ] `services/README.md` explica la estructura, los puertos y cómo añadir un servicio.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
