---
id: T-005
titulo: Contratos de las API y de los eventos
estado: pendiente
area: bases
depende_de: []
rutas:
  - contracts/**
rama: tarea/T-005-contratos
---

# T-005 · Contratos de las API y de los eventos

## Objetivo

Escribir, antes que el código, qué ofrece cada servicio y qué eventos se publican. Es lo que permite que un servicio y la aplicación que lo usa se construyan a la vez.

## Alcance

- Una especificación OpenAPI por servicio, sacada de las rutas del MVP.
- Esquema de cada evento del bus, con su sobre común.
- Modelo del caso en sus dos formas: la del técnico y la del cliente, dejando explícito qué campos no llegan nunca al cliente.
- Catálogo de errores comunes.
- `contracts/README.md`: cómo se versiona un contrato y cómo se propone un cambio.

Fuera de alcance:

- Generar código a partir de los contratos: lo decide cada tarea de servicio o de aplicación.
- El contrato del asistente de IA (T-040).

## Referencia en el MVP

- `mvp/LEEME-IA.md`, sección 6: tabla de rutas de la API.
- `mvp/server.js`: rutas, cuerpos y respuestas.
- `mvp/src/dominio.js`: tipos de evento, `vistaAgente` y `vistaPublica`.
- `mvp/src/ticketing.js`: operaciones del conector y vocabulario de cada herramienta.

## Hecho cuando

- [ ] Cada ruta del MVP tiene su sitio en el contrato de algún servicio, o consta por qué desaparece.
- [ ] Las especificaciones pasan un validador de OpenAPI.
- [ ] Cada evento tiene esquema y un ejemplo.
- [ ] La vista del cliente está descrita aparte y no contiene notas, evidencias internas ni motivos internos.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
