---
id: T-030
titulo: App del cliente
estado: pendiente
area: aplicacion
depende_de: [T-002, T-005, T-009]
rutas:
  - frontend/projects/customer/**
rama: tarea/T-030-app-cliente
---

# T-030 · App del cliente

## Objetivo

La aplicación con la que el cliente contacta con el CAU y sigue su caso sin tener que llamar para preguntar.

## Alcance

- Inicio: casos en curso, canales en el orden pedido por el equipo (formulario, teléfono, WhatsApp, correo, videollamada y chat), horario de su contrato y ayuda.
- Alta de un caso con deducción del servicio y del tipo, adjuntos y propuesta de artículos antes de enviar.
- Seguimiento: quién lo lleva, nivel, recorrido, compromiso de resolución y conversación.
- Mensajes y adjuntos, también pegando una captura.
- Confirmar la solución con valoración, o reabrir.
- Ayuda: buscador y artículos.
- Videollamada desde el caso.
- Avisos en vivo de lo que cambia.
- Pensada primero para móvil; instalable.

Fuera de alcance:

- Inicio de sesión real (T-018): mientras tanto, se elige la persona.

## Referencia en el MVP

- `mvp/public/cliente/app.js` y `cliente.css`.
- `mvp/public/comun/video.js`: videollamada.

## Hecho cuando

- [ ] Hace todo lo que hace la app del cliente del MVP.
- [ ] El nombre del técnico solo aparece si el servidor lo envía.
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
