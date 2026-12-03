# Decisiones

Qué está decidido, qué se propone y qué sigue abierto. Una sesión no da por tomada una decisión abierta: pregunta a la persona que dirige el proyecto y, cuando se decide, lo anota aquí.

## Decididas

| Decisión | Detalle |
| --- | --- |
| Separar el producto en aplicaciones y servicios | El MVP queda como referencia funcional y no se amplía |
| Frontend | Angular 21 con PrimeNG 21 |
| Capa de estilos propia sobre PrimeNG | En una carpeta del repositorio (`frontend/projects/ui`); las aplicaciones no usan PrimeNG directamente |
| Backend | Microservicios en .NET 10 |
| Otros lenguajes | Permitidos cuando el servicio lo pide; el asistente de IA, en Python |
| Asistente de IA | Se añade cuando las aplicaciones y los servicios funcionen. El prompt lo aporta la persona que dirige el proyecto |
| Trabajo en paralelo | Por tareas, con el protocolo de `tasks/README.md` |
| Nombre del producto | solvIA, con IA en mayúsculas. La identidad visual está en [DESIGN.md](../DESIGN.md). El espacio de nombres de .NET lo sigue: `SolvIA` |
| Prefijo de los componentes de las aplicaciones | `app-` en `customer`, `technician` y `panel`. El de la librería `ui` sigue como propuesta aparte (`ig-`) |
| Idioma y limpieza del código | Todo lo que tiene nombre en el código va en inglés: archivos, clases, métodos y variables, y también servicios, carpetas, proyectos, eventos, rutas HTTP y valores de datos. Sin comentarios y sin código basura. Documentación, interfaz y commits, en español. Los nombres canónicos están en el [glosario de convenciones.md](convenciones.md#glosario-de-nombres) y no se inventan otros. El MVP no se renombra; lo que queda en español en `frontend/` se renombra en T-009 |
| App del cliente en móvil, web y escritorio | Una sola aplicación de Angular con la librería `ui`, adaptable y pensada primero para móvil. Se empaqueta con Capacitor para Android e iOS (T-034) y con Electron para escritorio (T-035). Se descarta una app aparte en Ionic con su propia librería de componentes |

## Propuestas, pendientes de confirmar

Son la opción por defecto con la que están escritas las tareas. Si se cambia una, hay que revisar las tareas que la mencionan.

| Tema | Propuesta | Tareas afectadas |
| --- | --- | --- |
| Reparto en servicios | Los doce de [arquitectura.md](arquitectura.md) | Todas las de servicios |
| Un workspace de Angular con tres aplicaciones y una librería | Frente a un repositorio o un workspace por aplicación | T-001, T-002, T-030 a T-032 |
| Base de datos | PostgreSQL, una por servicio | T-003, T-004 |
| Bus de mensajes | RabbitMQ | T-003, T-004 |
| Gateway | YARP | T-020 |
| Tiempo real | SignalR | T-016 |
| Entorno local | Docker Compose | T-004 |
| Espacio de nombres de .NET | `SolvIA.<Servicio>` | T-003 |
| Prefijo de los componentes de la librería `ui` | `ig-` | T-002 |

## Abiertas

| Tema | Qué falta | Bloquea |
| --- | --- | --- |
| Inicio de sesión | El equipo pide Microsoft 365 y usuario con contraseña para el cliente. Falta decidir el proveedor y cómo entran los técnicos | T-018 |
| Herramientas de ticketing reales | Acceso a las API de Jira, ServiceNow y EKTNET. De EKTNET no se conoce la API | El paso de simulador a real en T-013 |
| WhatsApp y correo reales | Cuenta de WhatsApp Business y buzón | El paso de simulado a real en T-015 |
| Videollamada entre redes | Servidor STUN/TURN | T-016, fuera de la red local |
| Dónde se despliega | Nube, clúster o servidores propios | T-007 y lo que venga después |
| Integración continua | Depende de dónde se aloje el repositorio (aún no tiene remoto) | T-007 |
| Prompt y alcance del asistente de IA | Lo aporta la persona que dirige el proyecto | T-040 |
| Respuestas del cuestionario | Son de una sola persona de Soporte N2: conviene contrastarlas | Nada; puede cambiar reglas y equipos |
