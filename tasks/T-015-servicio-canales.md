---
id: T-015
titulo: Servicio Channels
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Channels/**
rama: tarea/T-015-servicio-canales
---

# T-015 · Servicio `Channels`

## Objetivo

Que un mensaje de WhatsApp o un correo se convierta en un caso, o se añada al que ya está abierto.

## Alcance

- Entrada por webhook para WhatsApp y para correo.
- Identificar al contacto por su teléfono o su dirección.
- Añadir al caso abierto del mismo remitente y canal, o abrir uno nuevo.
- Respuesta a un hilo de correo: se añade al mismo caso.

Fuera de alcance:

- Conectar una cuenta real de WhatsApp Business o un buzón: decisión abierta.

## Referencia en el MVP

- `mvp/server.js`: rutas `/api/canales/whatsapp` y `/api/canales/email`.
- `mvp/pruebas/flujos.mjs`: prueba del correo.

## Hecho cuando

- [ ] Un segundo mensaje del mismo remitente se añade al mismo caso.
- [ ] Un remitente desconocido se rechaza.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/health`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
