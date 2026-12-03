---
id: T-016
titulo: Servicio TiempoReal
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/TiempoReal/**
rama: tarea/T-016-servicio-tiempo-real
---

# T-016 · Servicio `TiempoReal`

## Objetivo

Que las aplicaciones se enteren al momento de lo que cambia, y que dos navegadores puedan establecer una videollamada.

## Alcance

- Escucha los eventos y avisa a quien corresponde: a los técnicos, la vista completa; al cliente, solo lo suyo y solo lo público.
- Señalización de la videollamada: llamar, responder, intercambiar señales y colgar.
- Reconexión.

Fuera de alcance:

- El vídeo en sí: va de navegador a navegador.
- Servidor STUN/TURN para redes distintas: decisión abierta.

## Referencia en el MVP

- `mvp/src/vivo.js`: difusión por conexión.
- `mvp/src/video.js`: señalización.
- `mvp/pruebas/flujos.mjs`: pruebas de tiempo real y de videoasistencia.

## Hecho cuando

- [ ] Un cliente no recibe nada de los casos de otro, ni notas internas. Hay prueba.
- [ ] La secuencia llamar, aceptar, señales y colgar funciona entre dos conexiones de prueba.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/salud`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
