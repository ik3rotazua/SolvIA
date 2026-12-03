---
id: T-004
titulo: Entorno local
estado: pendiente
area: bases
depende_de: [T-003]
rutas:
  - infra/**
rama: tarea/T-004-entorno-local
---

# T-004 · Entorno local

## Objetivo

Que cualquiera pueda levantar en su equipo, con un comando, todo lo que los servicios necesitan y los propios servicios.

## Alcance

- Bases de datos y bus de mensajes en contenedores, con una base de datos por servicio.
- Arranque de todos los servicios y de las aplicaciones, juntos o por separado.
- Fichero de ejemplo con la configuración local; el real, ignorado por git.
- Guía en `infra/README.md`: requisitos, arranque, puertos y cómo reiniciar los datos.

Fuera de alcance:

- Despliegue en un entorno real (decisión abierta).

## Referencia en el MVP

- `mvp/README.md`: la demo arranca con un solo comando; es el listón.

## Hecho cuando

- [ ] Con el repositorio recién clonado, los pasos de `infra/README.md` dejan todo en marcha.
- [ ] Parar y volver a arrancar no pierde los datos; hay un comando para reiniciarlos.
- [ ] No hay secretos en el repositorio.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
