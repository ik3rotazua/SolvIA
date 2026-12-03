---
id: T-009
titulo: Código en inglés y limpio: renombrado de lo existente
estado: pendiente
area: calidad
depende_de: [T-002, T-003]
rutas:
  - frontend/**
  - services/**
  - docs/** (solo para reflejar los nombres nuevos)
  - tasks/T-0*.md (solo las rutas y nombres que cambien)
rama: tarea/T-009-codigo-en-ingles
---

# T-009 · Código en inglés y limpio: renombrado de lo existente

## Objetivo

Dejar todo el código ya escrito conforme a la convención decidida el 2026-12-03: nombres en inglés, sin comentarios y sin código basura. El código nuevo ya la sigue; esta tarea arregla lo anterior.

## Alcance

- Renombrar a inglés archivos, carpetas de código, clases, componentes, selectores, métodos, propiedades, variables y pruebas que sigan en español en `frontend/` y `services/`.
- Quitar comentarios del código y pasar a los `README.md` lo que haga falta conservar.
- Quitar código sin usar, restos de plantillas y configuración que no se usa.
- Actualizar `docs/` y las tareas pendientes para que citen los nombres nuevos.

Fuera de alcance:

- `mvp/` y `mockup/`: son referencia y no se tocan.
- Textos de la interfaz, documentación y mensajes de commit: siguen en español.

## Referencia en el MVP

- No aplica.

## Hecho cuando

- [ ] Una búsqueda de identificadores en español en `frontend/` y `services/` solo encuentra textos de interfaz y valores de datos acordados.
- [ ] No queda ningún comentario en el código ni código sin usar; el lint lo comprueba donde se pueda.
- [ ] Compilación, lint y pruebas pasan en `frontend/` y en `services/`.
- [ ] `docs/` y las tareas pendientes usan los nombres nuevos.

## Necesita de otros

- **Decisión de la persona, antes de empezar:** si también se traducen los nombres que ya citan otras tareas y la arquitectura: servicios y carpetas (`Casos`, `Escalado`, `Compartido`…), proyectos de Angular (`cliente`, `tecnico`), eventos (`CasoEscalado`), rutas HTTP (`/salud`, `/api/casos`) y los valores de datos del dominio (estados, prioridades). Afecta a los contratos (T-005).
- **Cuándo se hace:** sus rutas coinciden con las de casi todas las tareas. Solo puede tomarse cuando no haya ninguna otra abierta sobre `frontend/` o `services/`, o repartida por carpetas.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
