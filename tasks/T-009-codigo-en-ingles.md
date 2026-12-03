---
id: T-009
titulo: Código en inglés y limpio: renombrado de lo que queda en frontend y repaso de services
estado: pendiente
area: calidad
depende_de: [T-002, T-003]
rutas:
  - frontend/**
  - services/** (solo el repaso final)
  - docs/frontend.md, docs/arquitectura.md y docs/convenciones.md (solo para quitar las notas de «renombrado pendiente»)
rama: tarea/T-009-codigo-en-ingles
---

# T-009 · Código en inglés y limpio: renombrado de lo que queda

## Objetivo

Dejar el código que se escribió antes de la decisión del 2026-12-03 conforme a ella: todo lo que tiene nombre va en inglés, sin comentarios y sin código basura. Los nombres son los del glosario de [docs/convenciones.md](../docs/convenciones.md#glosario-de-nombres). El código nuevo ya la sigue; esta tarea arregla lo anterior.

## Alcance

- `frontend/`: lo que T-001 dejó en español.
  - Carpetas y proyectos de las aplicaciones: `projects/cliente` → `projects/customer` y `projects/tecnico` → `projects/technician`, también en `angular.json`, `package.json`, `tsconfig.json`, `eslint.config.js` y `frontend/README.md`. `panel` y `ui` no cambian.
  - Archivos, clases, componentes, selectores, métodos, propiedades, variables y pruebas que sigan en español en las aplicaciones y en la configuración del workspace. La librería `ui` la pasa a inglés T-002 (`marca` → `brand`, `proveedor` → `provide-ui`…); aquí se repasa lo que quede (`reglas-aplicaciones.js`, el selector `ig-marca`…).
- `services/`: repaso final, por si T-003 dejó algún nombre en español. T-003 ya entrega los servicios, `Shared`, los eventos y `/health` en inglés.
- Quitar comentarios del código y pasar a los `README.md` lo que haga falta conservar.
- Quitar código sin usar, restos de plantillas y configuración que no se usa.
- Quitar de `docs/frontend.md`, `docs/arquitectura.md` y `docs/convenciones.md` las notas que dicen que el renombrado está pendiente.

Fuera de alcance:

- `mvp/` y `mockup/`: son referencia y no se tocan.
- Textos de la interfaz, documentación y mensajes de commit: siguen en español.
- Los nombres que citan `docs/` y las tareas: ya están en inglés (T-009.1).

## Referencia en el MVP

- No aplica.

## Hecho cuando

- [ ] `frontend/projects/customer` y `frontend/projects/technician` existen, y `ng build`, `ng test` y `ng serve` funcionan con esos nombres de proyecto.
- [ ] Una búsqueda de identificadores en español en `frontend/` y `services/` solo encuentra textos de interfaz.
- [ ] No queda ningún comentario en el código ni código sin usar; el lint lo comprueba donde se pueda.
- [ ] Compilación, lint y pruebas pasan en `frontend/` y en `services/`.
- [ ] `docs/` ya no dice que el renombrado está pendiente.

## Necesita de otros

- **Cuándo se hace:** después de T-002 y T-003, y antes que T-030, T-031 y T-032, que dependen de ella. Sus rutas coinciden con las de las tareas de `frontend/` y `services/`: solo puede tomarse cuando no haya ninguna otra abierta sobre esas carpetas, o repartida por carpetas.
- Fuera de sus rutas quedan nombres antiguos en el `README.md` de la raíz, `CLAUDE.md` y `AGENTS.md`, si los citan: se le piden a la persona.

## Notas

- La decisión que esta tarea tenía pendiente está tomada: todo en inglés, con el glosario de `docs/convenciones.md`. Incluye servicios, carpetas, proyectos, eventos, rutas HTTP y valores de datos.

## Resultado

_Se rellena al terminar._
