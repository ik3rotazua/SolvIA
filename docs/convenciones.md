# Convenciones

## Idioma

- Documentación, textos de la interfaz, comentarios y mensajes de commit, en español.
- En el código, los términos del dominio van en español y son los del MVP: caso, equipo, nivel, escalado, devolución, evidencia, artículo, regla, contrato. Lo que es del lenguaje o del framework se queda como es (`Controller`, `Service`, `Component`).
- Un mismo concepto se llama igual en la aplicación, en el contrato y en el servicio.

## Nombres

| Qué | Cómo | Ejemplo |
| --- | --- | --- |
| Servicio (.NET) | PascalCase, en `services/` | `services/Casos` |
| Servicio (otro lenguaje) | kebab-case | `services/asistente-ia` |
| Proyecto de Angular | minúsculas | `frontend/projects/tecnico` |
| Componente de la librería | prefijo `ig-` | `ig-chip-estado` |
| Evento | sustantivo + participio | `CasoEscalado` |
| Rama de una tarea | `tarea/<id>-<nombre>` | `tarea/T-010-servicio-casos` |

## Commits

- Uno por paso con sentido, con el identificador de la tarea delante: `T-010: alta y lectura de casos`.
- El mensaje dice qué cambia y por qué, no cómo.

## Pruebas

- Cada tarea se entrega con pruebas de lo que añade y con todas las existentes en verde.
- Los cuatro flujos del reto (A, B, C y D) tienen su prueba de extremo a extremo. Los guiones están en `mvp/public/demo/guiones.js` y las expectativas en `mvp/pruebas/flujos.mjs`: son la definición de «funciona».

## Documentación

- Cada aplicación y cada servicio tiene su `README.md`: qué hace, cómo se arranca, de qué depende.
- Si una tarea cambia cómo funciona algo descrito en `docs/`, actualiza `docs/` en la misma tarea, siempre que el archivo esté entre sus rutas. Si no lo está, lo anota en la tarea.
- Lo simulado se rotula como simulado, en la interfaz y en la documentación.

## Seguridad

- Sin secretos en el repositorio. La configuración local va en ficheros ignorados por git, con un ejemplo versionado.
- En la interfaz, el texto de un usuario nunca se inserta como HTML.
- El cliente solo ve lo suyo y nunca lo interno; se comprueba en el servidor y tiene pruebas.
