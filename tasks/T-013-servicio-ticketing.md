---
id: T-013
titulo: Servicio Ticketing
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Ticketing/**
rama: tarea/T-013-servicio-ticketing
---

# T-013 · Servicio `Ticketing`

## Objetivo

Mantener cada caso al día en la herramienta de ticketing de su cliente, en los dos sentidos, sin que el resto del sistema sepa qué herramienta hay detrás.

## Alcance

- Escucha los eventos de `Cases` y los convierte en trabajos: crear, actualizar, comentar y adjuntar.
- Cola persistente con reintentos de espera creciente; si la herramienta se cae, el resto sigue.
- Un adaptador por herramienta con el vocabulario de cada una: Jira, ServiceNow y EKTNET. En esta tarea hablan con el simulador.
- Webhook de entrada: una nota escrita en la herramienta llega al caso, sin eco de vuelta.
- Estado del conector, registro de llamadas y tabla de mapeo para el panel.

Fuera de alcance:

- Los adaptadores contra las API reales: requieren acceso y están en `docs/decisiones.md`.
- El simulador (T-014).

## Referencia en el MVP

- `mvp/src/ticketing.js`: cola, vocabularios y adaptador.
- `mvp/pruebas/flujos.mjs`: las cuatro pruebas de ticketing.

## Hecho cuando

- [ ] Un caso de cada cliente acaba en su herramienta, con su numeración y sus nombres de campo.
- [ ] Con la herramienta caída, la cola crece; al volver, se vacía sola. Hay prueba.
- [ ] Una nota escrita en la herramienta llega al caso una sola vez.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/health`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
