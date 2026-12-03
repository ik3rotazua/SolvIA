---
id: T-020
titulo: Gateway
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Gateway/**
rama: tarea/T-020-gateway
---

# T-020 · `Gateway`

## Objetivo

La única puerta de entrada de las aplicaciones a los servicios.

## Alcance

- Enrutado de cada ruta pública al servicio que la atiende, según los contratos.
- Validación de la identidad y paso de quién es a los servicios.
- Límites de tamaño y de frecuencia.
- CORS para las tres aplicaciones.
- Paso de las conexiones de tiempo real.

Fuera de alcance:

- Lógica de negocio: el `Gateway` no compone ni transforma respuestas.

## Referencia en el MVP

- `mvp/server.js`: tabla de rutas.

## Hecho cuando

- [ ] Cada ruta de los contratos llega a su servicio.
- [ ] Una petición sin identidad se rechaza antes de llegar a ningún servicio.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/salud`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Hasta que `Identidad` (T-018) exista, la identidad se valida con el modo de demo acordado en los contratos.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
