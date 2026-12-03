---
id: T-017
titulo: Servicio Evidencias
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Evidencias/**
rama: tarea/T-017-servicio-evidencias
---

# T-017 · Servicio `Evidencias`

## Objetivo

Guardar y servir los adjuntos de los casos de forma segura.

## Alcance

- Subida con límite de tamaño y tipo.
- Descarga con permisos: el cliente solo ve las evidencias públicas de sus casos.
- Los archivos se sirven aislados, sin que el navegador los ejecute.
- Almacenamiento en disco en local, detrás de una interfaz que permita cambiarlo.

Fuera de alcance:

- Antivirus y almacenamiento en la nube.

## Referencia en el MVP

- `mvp/server.js`: subida y servicio de evidencias.
- `mvp/pruebas/flujos.mjs`: prueba de evidencias.

## Hecho cuando

- [ ] No se puede leer nada fuera de la carpeta de evidencias. Hay prueba.
- [ ] Un cliente no puede descargar una evidencia interna. Hay prueba.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/salud`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
