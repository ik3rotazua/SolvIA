---
id: T-010
titulo: Servicio Casos
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Casos/**
rama: tarea/T-010-servicio-casos
---

# T-010 · Servicio `Casos`

## Objetivo

El corazón del producto: el ciclo de vida del caso, con un único ticket de principio a fin y dos vistas del mismo caso, la del técnico y la del cliente.

## Alcance

- Alta de un caso por el cliente, por un canal conectado o por un técnico del CAU en nombre del cliente.
- Mensajes, notas internas y registro de evidencias.
- Tomar, esperar al cliente y reclasificar.
- Revisión de artículos antes de escalar.
- Escalado desde cualquier nivel, con motivo, resumen de traspaso, mensaje para el cliente y corrección de la propuesta de las reglas.
- Devolución al CAU: sin exigir revisión de artículos ni motivo de corrección.
- Técnico dedicado: el caso le llega ya asignado si está en el equipo de destino.
- Prioridad y plazos según el contrato del cliente.
- Resolver, confirmar con valoración y reabrir.
- Permisos: cada cliente ve solo lo suyo; cada equipo actúa solo en su cola.
- Publicación de un evento por cada cosa que ocurre.

Fuera de alcance:

- Calcular la propuesta de destino: se le pide a `Escalado` (T-011).
- Buscar artículos: se le pide a `Conocimiento` (T-012).
- Guardar los archivos: `Evidencias` (T-017).
- Hablar con la herramienta de ticketing: `Ticketing` (T-013).

## Referencia en el MVP

- `mvp/src/dominio.js`: todo el ciclo de vida y las dos vistas.
- `mvp/pruebas/flujos.mjs`: lo que tiene que seguir siendo verdad.

## Hecho cuando

- [ ] Los cuatro flujos (A, B, C y D) se pueden recorrer por su API, con `Escalado` y `Conocimiento` simulados.
- [ ] Hay una prueba que comprueba que la vista del cliente no contiene notas, evidencias internas ni motivos internos.
- [ ] Hay pruebas de los permisos.
- [ ] Cada operación publica su evento según el contrato.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/salud`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
