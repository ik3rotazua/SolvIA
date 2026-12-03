---
id: T-011
titulo: Servicio Escalation
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Escalation/**
rama: tarea/T-011-servicio-escalado
---

# T-011 · Servicio `Escalation`

## Objetivo

Clasificar el texto de un caso y proponer a qué equipo debe ir, explicando siempre por qué. Gestionar las reglas y aprender de las correcciones de los técnicos.

## Alcance

- Clasificador de texto en español: deduce servicio y tipo de incidencia.
- Motor de reglas con las condiciones del MVP: cliente, contrato, tipo, servicio, prioridad, nivel y equipo de origen, palabras y pruebas ya realizadas.
- Propuesta principal y alternativas, con la regla aplicada y los motivos.
- Alta, activación y prioridad de las reglas; uso de cada regla.
- Simulador: qué se propondría para un caso inventado.
- Detección de correcciones repetidas y propuesta de convertirlas en regla.

Fuera de alcance:

- Ejecutar el escalado: lo hace `Cases`.

## Referencia en el MVP

- `mvp/src/inteligencia.js`: clasificador y motor de reglas.
- `mvp/src/texto.js`: normalización y raíces de palabra en español.
- `mvp/src/panel.js`: uso de las reglas, patrones y alta de reglas.
- `mvp/config/reglas.json`: las 21 reglas.

## Hecho cuando

- [ ] Con las reglas del MVP, propone lo mismo que el MVP en los cuatro flujos.
- [ ] Cada propuesta incluye la regla y los motivos.
- [ ] Es determinista: la misma entrada da la misma salida.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/health`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
