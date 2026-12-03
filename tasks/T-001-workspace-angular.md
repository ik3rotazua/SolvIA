---
id: T-001
titulo: Workspace de Angular 21
estado: pendiente
area: bases
depende_de: []
rutas:
  - frontend/** (la configuración del workspace y los cuatro proyectos vacíos)
  - docs/frontend.md
rama: tarea/T-001-workspace-angular
---

# T-001 · Workspace de Angular 21

## Objetivo

Crear en `frontend/` el workspace de Angular 21 con los cuatro proyectos ya registrados y vacíos: la librería `ui` y las aplicaciones `cliente`, `tecnico` y `panel`. Después de esta tarea, nadie más debería tener que tocar `angular.json` ni `package.json`.

## Alcance

- Workspace con Angular 21 y PrimeNG 21 instalados, con las opciones de andamiaje decididas con la documentación de la versión delante (constructor, ejecutor de pruebas, modo sin zonas).
- Proyectos `ui` (librería), `cliente`, `tecnico` y `panel` (aplicaciones), cada uno con una pantalla mínima que arranca.
- Las tres aplicaciones consumen la librería `ui` desde el propio workspace.
- Lint y formato configurados para todo el workspace, con el hueco para la regla que prohíbe importar `primeng` fuera de `ui` (la regla la escribe T-002).
- Comandos de arranque, compilación y pruebas por proyecto, anotados en `frontend/README.md`.
- Anotar en `docs/frontend.md` las opciones elegidas.

Fuera de alcance:

- El tema y los componentes de la librería (T-002).
- Las pantallas de cada aplicación (T-030 a T-032).

## Referencia en el MVP

- `mvp/public/`: las tres pantallas que se convertirán en aplicaciones.

## Hecho cuando

- [ ] Las tres aplicaciones compilan y arrancan, cada una en su puerto.
- [ ] La librería `ui` compila y las aplicaciones la importan.
- [ ] Lint y pruebas pasan en los cuatro proyectos.
- [ ] `frontend/README.md` explica cómo arrancar, compilar y probar.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
