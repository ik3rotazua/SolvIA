---
id: T-014
titulo: Simulador de herramientas de ticketing
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/ItsmSimulator/**
rama: tarea/T-014-simulador-itsm
---

# T-014 · Simulador de herramientas de ticketing

## Objetivo

Hacer de «la otra parte» de la integración en desarrollo y en la demo: tres herramientas simuladas, cada una con su numeración y su vocabulario.

## Alcance

- API por herramienta: listar, crear, leer, actualizar, comentar, adjuntar y escribir una nota de trabajo.
- Aviso por webhook cuando alguien escribe una nota.
- Caída simulada, para probar la cola del conector.
- Una pantalla sencilla para ver los incidentes, o una API suficiente para que la pinte el panel.

Fuera de alcance:

- Imitar la API real de cada herramienta: solo su vocabulario, y así debe constar.

## Referencia en el MVP

- `mvp/src/simulador-itsm.js`.
- `mvp/public/ticketing/app.js`: la pantalla actual.

## Hecho cuando

- [ ] Las tres herramientas numeran y nombran sus campos como en el MVP.
- [ ] Está rotulado como simulador en su interfaz y en su documentación.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/health`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
