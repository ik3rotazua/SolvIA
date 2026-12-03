# Integra Asiste · Reto 06

Antes de hacer nada, lee **[LEEME-IA.md](LEEME-IA.md)**: tiene el contexto completo del proyecto, su estado y las decisiones abiertas.

Lo imprescindible:

- Node.js 20 o superior, sin dependencias. Arranca con `node server.js` (puerto 4600; otro puerto con la variable `PORT`).
- `npm test` pasa (19 pruebas de extremo a extremo). Tiene que seguir pasando después de cualquier cambio.
- Los guiones de la demo (`public/demo/guiones.js`) son también las pruebas: lo que se enseña es lo que se comprueba.
- Código, comentarios y textos en español. Sin librerías externas. En la interfaz, nunca `innerHTML` con texto de usuario.
- Lo que depende de Integra va en `config/`, no en el código.
