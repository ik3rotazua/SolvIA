# solvIA · Reto 06

La app con la que los clientes de Servicios Gestionados contactan con el CAU de primer nivel, con escalado a los equipos especialistas y un único ticket de principio a fin.

Este repositorio está pasando de una demo de una sola pieza (`mvp/`) a un producto separado en aplicaciones y servicios. Después se añadirá un asistente de IA.

## Estado

| Carpeta | Qué es | Estado |
| --- | --- | --- |
| `mvp/` | Demo completa en Node sin dependencias. Es la **referencia funcional**: lo que hace el MVP es lo que tiene que hacer el producto | Terminada, `npm test` en verde. No se amplía |
| `mockup/` | Maqueta navegable anterior al MVP | Referencia visual |
| `docs/` | Arquitectura, convenciones y decisiones del producto nuevo | En redacción |
| `tasks/` | El trabajo dividido en tareas, con el protocolo para que varias sesiones no se pisen | Tareas iniciales creadas |
| `frontend/` | Workspace de Angular 21 con las aplicaciones y la librería de componentes | Sin crear (tarea T-001) |
| `services/` | Microservicios en .NET 10 (y Python para el asistente de IA) | Sin crear (tarea T-003) |
| `contracts/` | Contratos de las API y de los eventos entre servicios | Sin crear (tarea T-005) |
| `infra/` | Entorno local: bases de datos, bus de mensajes y arranque | Sin crear (tarea T-004) |

## Tecnología

- **Frontend:** Angular 21 con PrimeNG 21. Sobre PrimeNG va una capa propia de estilos y componentes (`frontend/projects/ui`); las aplicaciones no usan PrimeNG directamente. Ver [docs/frontend.md](docs/frontend.md).
- **Backend:** microservicios en .NET 10. Se admiten otros lenguajes donde tenga sentido; el asistente de IA irá en Python. Ver [docs/backend.md](docs/backend.md).
- **Asistente de IA:** pendiente de recibir el prompt. Ver [docs/asistente-ia.md](docs/asistente-ia.md).

## Por dónde empezar

| Si quieres… | Lee |
| --- | --- |
| Entender cómo se divide el producto | [docs/arquitectura.md](docs/arquitectura.md) |
| Coger una tarea | [tasks/README.md](tasks/README.md) |
| Saber qué está decidido y qué no | [docs/decisiones.md](docs/decisiones.md) |
| Ver cómo se escribe el código | [docs/convenciones.md](docs/convenciones.md) |
| Ver el producto funcionando hoy | [mvp/README.md](mvp/README.md) |

## Ver la demo actual

Hace falta Node.js 20 o superior.

```
cd mvp
node server.js
```

Se abre en <http://localhost:4600>.
