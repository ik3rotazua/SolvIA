---
id: T-006
titulo: Herramientas para el tablero de tareas
estado: pendiente
area: bases
depende_de: []
rutas:
  - tasks/herramientas/**
rama: tarea/T-006-herramientas-tareas
---

# T-006 · Herramientas para el tablero de tareas

## Objetivo

Un guion que haga cómodo y difícil de equivocar el protocolo de `tasks/README.md`: ver qué hay libre, tomar una tarea y comprobar que una rama no se ha salido de sus rutas.

## Alcance

- `listar`: tabla con cada tarea, su estado real (cruzando el archivo en `main` con las ramas `tarea/*`) y si está libre.
- `tomar <id>`: crea el worktree y la rama, marca `en-curso` y hace el primer commit; falla con un mensaje claro si ya está tomada o le faltan dependencias.
- `comprobar`: avisa si la rama actual ha tocado archivos fuera de las `rutas` de su tarea.
- Sin dependencias que instalar.

Fuera de alcance:

- Cambiar el protocolo: si hace falta, se propone a la persona.

## Referencia en el MVP

- `tasks/README.md`: el protocolo que automatiza.

## Hecho cuando

- [ ] Los tres comandos funcionan en Windows (PowerShell) y en Git Bash.
- [ ] `tomar` falla sin efectos secundarios si la rama ya existe.
- [ ] `tasks/herramientas/README.md` explica el uso.

## Necesita de otros

Al terminar, conviene enlazar las herramientas desde `tasks/README.md`, que no está entre las rutas de esta tarea: pídeselo a la persona.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
