---
id: T-031
titulo: Consola del técnico
estado: pendiente
area: aplicacion
depende_de: [T-002, T-005, T-009]
rutas:
  - frontend/projects/technician/**
rama: tarea/T-031-consola-tecnico
---

# T-031 · Consola del técnico

## Objetivo

La herramienta de trabajo del CAU y de los equipos especialistas: la misma para todos los niveles.

## Alcance

- Cola por equipo, mía y de todos, con prioridad y plazo.
- Historial completo del caso, con la tarjeta de traspaso al recibir un escalado.
- Responder al cliente, notas internas y evidencias públicas o internas.
- Columna de contexto: recorrido, artículos sugeridos con su fuente, evidencias, clasificación, compromisos y cliente (herramienta de ticketing, técnico dedicado y horario).
- Diálogo de escalado en cuatro pasos: artículos, reclasificación, destino con la propuesta de las reglas y motivo.
- Devolver al CAU, con su propio diálogo.
- Resolver, con el artículo que lo resolvió.
- Registrar una llamada en nombre del cliente.
- Videoasistencia con captura de fotograma como evidencia.
- Avisos en vivo.

Fuera de alcance:

- Inicio de sesión real (T-018): mientras tanto, se elige el técnico.

## Referencia en el MVP

- `mvp/public/tecnico/app.js` y `tecnico.css`.
- `mvp/public/comun/video.js`.

## Hecho cuando

- [ ] Hace todo lo que hace la consola del MVP.
- [ ] No se puede escalar sin revisar los artículos sugeridos; sí se puede devolver al CAU.
- [ ] Cambiar el destino propuesto exige explicar por qué.
- [ ] Funciona con respuestas simuladas según los contratos y, si el `Gateway` está disponible, contra él.
- [ ] Las pruebas de la aplicación pasan.
- [ ] La aplicación no importa nada de `primeng`: solo de la librería `ui`.
- [ ] Su `README.md` explica cómo se arranca y contra qué servicios trabaja.

## Necesita de otros

- T-009 renombra antes la carpeta y el proyecto de esta aplicación (`cliente` → `customer`, `tecnico` → `technician`). Si al tomar la tarea la carpeta de `rutas` todavía no existe, T-009 no está fusionada: no se empieza.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
