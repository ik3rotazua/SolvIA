# Backend

Microservicios en .NET 10. Se admite otro lenguaje cuando el servicio lo pide; el asistente de IA irá en Python.

## Estructura

```
services/
  SolvIA.slnx                    solución con todos los proyectos (tarea T-003)
  Directory.Build.props          versión de .NET, avisos como errores, análisis
  Directory.Packages.props       versiones de los paquetes, en un solo sitio
  Compartido/                    lo común: eventos, errores, identidad, observabilidad
  Gateway/  Identidad/  Casos/  Escalado/  Conocimiento/  Evidencias/
  Ticketing/  Canales/  TiempoReal/  Analitica/  SimuladorItsm/
  asistente-ia/                  Python (más adelante)
```

La tarea T-003 crea la solución **con todos los servicios ya registrados**, cada uno con un proyecto mínimo que arranca y responde a `/salud`. Así las tareas de cada servicio trabajan solo dentro de su carpeta y nadie más toca la solución ni los ficheros `Directory.*`.

## Forma de un servicio

```
Casos/
  src/Casos.Api/         entrada HTTP, configuración y arranque
  src/Casos.Dominio/     reglas del negocio, sin dependencias de infraestructura
  src/Casos.Datos/       persistencia y mensajería
  tests/Casos.Pruebas/   pruebas del dominio y de la API
  README.md              qué hace, cómo se arranca, qué publica y qué consume
```

Un servicio pequeño (`Canales`, `SimuladorItsm`) puede quedarse en un solo proyecto. Las capas no son un fin: se separan cuando hay algo que separar.

## Reglas

- **Cada servicio es dueño de sus datos.** Nadie lee la base de datos de otro: se pide por su API o se escucha su evento.
- **El contrato va primero.** La API y los eventos de un servicio están en `contracts/` antes de escribirlo. Cambiar un contrato es un cambio en `contracts/`, con su propia tarea si afecta a otros.
- **El dominio no conoce la herramienta de ticketing.** `Casos` publica eventos; `Ticketing` decide qué hacer con ellos. Igual que en el MVP.
- **La vista del cliente se construye en el servidor.** `Casos` devuelve dos formas del mismo caso según quién pregunta. Ninguna aplicación filtra por su cuenta lo que el cliente no debe ver.
- **La configuración de Integra no va en el código:** equipos, catálogo, contratos, clientes, reglas y artículos se cargan como datos (`datos/`, tarea T-008).
- **Todo servicio expone** `/salud`, trazas y registros con el identificador del caso, para poder seguir un caso de un servicio a otro.

## Comunicación

| Para qué | Cómo |
| --- | --- |
| Aplicación → servicio | HTTP por el `Gateway` |
| Servicio → servicio, con respuesta inmediata | HTTP directo, con reintentos y tiempo máximo |
| Servicio → servicio, para avisar de algo que ha pasado | Evento en el bus de mensajes |
| Servidor → aplicación | `TiempoReal` |

Los eventos que publica `Casos` son la columna del sistema. Borrador de la lista, a cerrar en T-005 a partir de los tipos de evento de `mvp/src/dominio.js`: `CasoCreado`, `MensajeAgregado`, `NotaAgregada`, `EvidenciaAdjuntada`, `CasoTomado`, `CasoReclasificado`, `ArticuloRevisado`, `CasoEscalado` (con `devolucion`), `CasoResuelto`, `CasoReabierto`, `CasoCerrado`, `VideoasistenciaRegistrada`.

## Tecnología propuesta

Lo que sigue son propuestas; lo decidido y lo abierto está en [decisiones.md](decisiones.md).

| Pieza | Propuesta |
| --- | --- |
| API | ASP.NET Core con API mínimas y OpenAPI |
| Datos | PostgreSQL, una base de datos por servicio |
| Bus de mensajes | RabbitMQ |
| Gateway | YARP |
| Tiempo real | SignalR |
| Entorno local | Docker Compose (alternativa: .NET Aspire) |
| Pruebas | xUnit, con contenedores para las de integración |

## Servicios en otros lenguajes

Un servicio que no sea .NET cumple lo mismo que los demás: carpeta propia en `services/`, contrato en `contracts/`, `/salud`, mismo bus, mismo formato de registros y arranque desde `infra/`. No comparte código con los de .NET: se entiende con ellos por contrato.
