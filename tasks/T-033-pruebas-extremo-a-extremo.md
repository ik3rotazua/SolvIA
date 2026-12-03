---
id: T-033
titulo: Los cuatro flujos de extremo a extremo
estado: pendiente
area: calidad
depende_de: [T-004, T-008, T-010, T-011, T-012, T-013, T-014, T-015, T-016, T-017, T-019, T-020, T-030, T-031, T-032]
rutas:
  - e2e/**
rama: tarea/T-033-pruebas-extremo-a-extremo
---

# T-033 · Los cuatro flujos de extremo a extremo

## Objetivo

Demostrar que el producto separado hace lo mismo que el MVP: los cuatro flujos del reto, con todas las piezas reales en marcha.

## Alcance

- Los guiones A, B, C y D contra el entorno local completo, por la API.
- Los mismos flujos en el navegador, con las tres aplicaciones.
- Las comprobaciones transversales del MVP: permisos, tiempo real, ticketing en los dos sentidos, caída de la herramienta, técnico dedicado, devolución al CAU, reapertura y evidencias.
- Una demo guiada equivalente a la del MVP, si se decide mantenerla.

Fuera de alcance:

- Arreglar los servicios o las aplicaciones: lo que falle se anota y va a la tarea de su pieza.

## Referencia en el MVP

- `mvp/public/demo/guiones.js`: los cuatro guiones.
- `mvp/pruebas/flujos.mjs`: las 19 pruebas.

## Hecho cuando

- [ ] Cada prueba de `mvp/pruebas/flujos.mjs` tiene su equivalente y pasa.
- [ ] Los cuatro flujos se recorren en el navegador.
- [ ] `e2e/README.md` explica cómo ejecutarlas.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
