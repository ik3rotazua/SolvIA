---
id: T-032
titulo: Panel
estado: pendiente
area: aplicacion
depende_de: [T-002, T-005, T-009]
rutas:
  - frontend/projects/panel/**
rama: tarea/T-032-panel
---

# T-032 · Panel

## Objetivo

La vista de dirección: cómo va el servicio, cómo se comportan las reglas y cómo está la integración con ticketing.

## Alcance

- Resumen: indicadores, los cuatro flujos, propuestas aceptadas y corregidas, devueltos al CAU, carga por equipo y canales.
- Patrones de corrección, con el botón para convertirlos en regla.
- Reglas: lista, activar y desactivar, alta y simulador (incluido «ya se probó el artículo»).
- Integración: estado del conector, una tarjeta por herramienta, cola pendiente, mapeo de campos por herramienta y registro de llamadas.
- Simular una caída de la herramienta, rotulado como función de demo.

Fuera de alcance:

- La pantalla del ticketing simulado: T-014.

## Referencia en el MVP

- `mvp/public/panel/app.js` y `panel.css`.

## Hecho cuando

- [ ] Hace todo lo que hace el panel del MVP.
- [ ] Funciona con respuestas simuladas según los contratos y, si el `Gateway` está disponible, contra él.
- [ ] Las pruebas de la aplicación pasan.
- [ ] La aplicación no importa nada de `primeng`: solo de la librería `ui`.
- [ ] Su `README.md` explica cómo se arranca y contra qué servicios trabaja.

## Necesita de otros

- T-009 renombra antes las otras dos aplicaciones y repasa `frontend/`; `panel` conserva su nombre. Se espera a que esté fusionada para no cruzarse con ella.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
