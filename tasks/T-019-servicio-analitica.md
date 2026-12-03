---
id: T-019
titulo: Servicio Analytics
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Analytics/**
rama: tarea/T-019-servicio-analitica
---

# T-019 · Servicio `Analytics`

## Objetivo

Los indicadores del panel, calculados a partir de los eventos y sin consultar las bases de datos de otros servicios.

## Alcance

- Totales y casos abiertos por nivel y por equipo.
- Los cuatro flujos: casos, porcentaje y tiempo medio.
- Resuelto en el CAU, primera respuesta, resolución, cumplimiento de plazos y satisfacción.
- Escalados: propuestas aceptadas, corregidas, con artículos revisados y devueltos al CAU.
- Canales de entrada y artículos que más casos evitan.

Fuera de alcance:

- Las reglas y los patrones de corrección: son de `Escalation` (T-011).

## Referencia en el MVP

- `mvp/src/panel.js`: función `panel`.
- `mvp/src/dominio.js`: `flujoDe`.

## Hecho cuando

- [ ] Con los datos de ejemplo, las cifras coinciden con las del panel del MVP.
- [ ] Las devoluciones al CAU se cuentan aparte de los escalados.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/health`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
