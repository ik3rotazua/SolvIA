---
id: T-035
titulo: App del cliente en escritorio, con Electron
estado: pendiente
area: aplicacion
depende_de: [T-030]
rutas:
  - frontend/desktop/**
rama: tarea/T-035-cliente-escritorio
---

# T-035 · App del cliente en escritorio, con Electron

## Objetivo

Empaquetar la app del cliente como aplicación instalable de escritorio sin duplicar código: es la misma aplicación de Angular que se sirve en la web, dentro de una ventana de Electron.

## Alcance

- Proyecto de Electron en `frontend/desktop/`, con su propio `package.json`, que toma la compilación de la app del cliente.
- Ventana con aislamiento de contexto, sin integración de Node en la página y con la navegación externa abierta en el navegador del sistema.
- Permisos de cámara y micrófono para la videollamada, pedidos solo para la propia aplicación.
- Instalador para Windows, con el icono de la marca.
- Dirección del `Gateway` configurable por entorno.
- Comandos de arranque y empaquetado en `frontend/desktop/README.md`.

Fuera de alcance:

- Firma del instalador y actualizaciones automáticas.
- Instaladores para macOS y Linux: se deja preparado, sin probar.

## Referencia en el MVP

- `mvp/public/cliente/`: la app que se empaqueta.

## Hecho cuando

- [ ] La aplicación arranca en Windows y permite abrir un caso y seguirlo.
- [ ] Se genera un instalador de Windows que instala y arranca.
- [ ] La página no tiene acceso a Node y los enlaces externos no se abren dentro de la ventana.
- [ ] `frontend/desktop/README.md` explica requisitos, arranque y empaquetado, y qué no se ha podido probar.

## Necesita de otros

- Si hace falta un cambio en la app del cliente, se anota aquí: es de T-030.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
