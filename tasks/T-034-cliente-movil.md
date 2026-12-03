---
id: T-034
titulo: App del cliente en móvil, con Capacitor
estado: pendiente
area: aplicacion
depende_de: [T-030]
rutas:
  - frontend/mobile/**
rama: tarea/T-034-cliente-movil
---

# T-034 · App del cliente en móvil, con Capacitor

## Objetivo

Empaquetar la app del cliente como aplicación de Android e iOS sin duplicar código: es la misma aplicación de Angular que se sirve en la web, dentro de un contenedor de Capacitor.

## Alcance

- Proyecto de Capacitor en `frontend/mobile/`, con su propio `package.json`, que toma la compilación de la app del cliente.
- Proyecto de Android generado y arrancando en emulador. El de iOS, generado; compilarlo necesita un Mac.
- Adjuntar evidencias con la cámara y con los archivos del dispositivo.
- Áreas seguras, barra de estado, botón de atrás de Android, icono y pantalla de arranque con la marca.
- Dirección del `Gateway` configurable por entorno.
- Comandos de compilación y arranque en `frontend/mobile/README.md`.

Fuera de alcance:

- Publicar en las tiendas.
- Notificaciones push.
- Componentes de Ionic: la interfaz es la de la librería `ui`.

## Referencia en el MVP

- `mvp/public/cliente/`: la app del cliente ya es instalable desde el navegador.

## Hecho cuando

- [ ] La app arranca en un emulador de Android y permite abrir un caso y seguirlo.
- [ ] Se adjunta una foto hecha con la cámara.
- [ ] El contenido no queda tapado por la barra de estado ni por los gestos del sistema.
- [ ] `frontend/mobile/README.md` explica requisitos, compilación y arranque, y qué no se ha podido probar.

## Necesita de otros

- Si hace falta un cambio en la app del cliente (por ejemplo, un punto de entrada para la cámara), se anota aquí: es de T-030.
- Lo que solo sirva para la videollamada en móvil depende de T-016.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
