# Asistente de IA

**Pendiente.** Se añade cuando las aplicaciones y los servicios funcionen. El prompt lo aporta la persona que dirige el proyecto; hasta que llegue, la tarea T-040 está bloqueada y nadie debe empezarla ni inventar el alcance.

## Lo que ya se sabe

- Será un servicio propio, en Python, en `services/ai-assistant`.
- Cumple las mismas reglas que cualquier servicio que no sea .NET (ver [backend.md](backend.md)): contrato en `contracts/`, `/health`, mismo bus, arranque desde `infra/`.
- Se entiende con el resto por contrato: no lee bases de datos de otros servicios.

## Lo que falta por saber

- El prompt y qué tiene que hacer el asistente.
- Para quién es: el cliente, el técnico o los dos.
- Qué datos puede ver y qué acciones puede ejecutar. El cliente nunca ve lo interno; el asistente tampoco puede enseñárselo.
- Qué modelo y qué proveedor se usan.

## Dónde encajaría

El MVP ya tiene tres piezas deterministas que un asistente podría complementar, sin sustituirlas: el clasificador de texto, el buscador de la base de conocimiento y el resumen de traspaso al escalar (`mvp/src/inteligencia.js`, `mvp/src/dominio.js`). Es una observación, no un alcance.
