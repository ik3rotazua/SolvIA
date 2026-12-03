---
id: T-007
titulo: Integración continua
estado: bloqueada
area: calidad
depende_de: [T-001, T-003]
rutas:
  - .github/** (o la carpeta del sistema de integración continua que se elija)
rama: tarea/T-007-integracion-continua
---

# T-007 · Integración continua

> **Bloqueada.** El repositorio todavía no tiene remoto y no está decidido dónde se alojará ni qué sistema de integración continua se usará. Ver `docs/decisiones.md`.

## Objetivo

Que cada rama compile, pase el lint y las pruebas antes de fusionarse.

## Alcance

- Compilación, lint y pruebas del frontend y del backend.
- Validación de los contratos.
- Comprobación de que la rama solo toca las rutas de su tarea (con la herramienta de T-006, si existe).

Fuera de alcance:

- Despliegue.

## Hecho cuando

- [ ] Una rama con una prueba rota no pasa.
- [ ] El tiempo de una ejecución queda anotado en la documentación.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
