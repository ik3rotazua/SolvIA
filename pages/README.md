# El MVP en GitHub Pages

GitHub Pages solo sirve ficheros y el MVP necesita su servidor de Node. Esta carpeta genera una versión
del MVP en la que **ese mismo servidor corre dentro del navegador**, sin modificar nada de `mvp/`.

```
node pages/build.mjs --base /SolvIA --out _site
node pages/serve.mjs --base /SolvIA
```

El segundo comando lo sirve en <http://localhost:4700/SolvIA/> igual que lo haría Pages. La publicación la hace
sola la action `.github/workflows/pages.yml` al subir a `main` cambios en `mvp/` o en `pages/`.

## Cómo funciona

| Pieza | Qué hace |
| --- | --- |
| `serve.mjs` | Sirve en local el sitio generado, solo ficheros y bajo una ruta base, como GitHub Pages |
| `build.mjs` | Copia `mvp/public` anteponiendo la ruta base del sitio, e inyecta `bridge.js` en cada página. Copia `mvp/server.js`, `mvp/src` y `mvp/config` a `_srv/` cambiando los módulos de Node por los de `browser/shims/` |
| `assets/` | El símbolo (`logo.png`), el logo con el nombre (`wordmark.png`), los dos con fondo transparente, y el icono de la app (`app-icon.png`). El build los publica en `brand/` y sustituye con ellos la marca dibujada del MVP: el logo con nombre en la portada y en la app del cliente, el símbolo en las barras oscuras (donde el nombre en tinta no se leería), y el icono en la pestaña y el manifiesto |
| `browser/worker.js` | Un worker compartido por todas las pestañas: arranca el servidor del MVP y le entrega las peticiones |
| `browser/bridge.js` | En cada página, desvía al worker lo que se pide por `fetch` a `/api/` y `/sim/`, y el WebSocket de `/api/vivo` |
| `browser/shims/` | Sustitutos de `node:fs`, `node:http`, `node:path`, `node:crypto`… Los datos se guardan en IndexedDB |

Detalles que el código da por sabidos:

- El servidor se llama a sí mismo por HTTP (el conector de ticketing y el simulador, en `http://127.0.0.1:4600`). En el worker esas llamadas no salen a la red: se entregan directamente al propio servidor.
- Las evidencias no tienen una dirección que Pages pueda servir. El worker las devuelve como direcciones `blob:` y antepone la ruta base del sitio a las rutas públicas que aparecen en las respuestas.
- El WebSocket de `/api/vivo` se sustituye por mensajes entre la página y el worker. Una pestaña que se cierra de golpe no avisa: si deja de dar señales durante dos minutos y medio, el worker suelta sus conexiones.
- La huella de `node:crypto` no es criptográfica: el servidor solo la usa para detectar cambios en la configuración.
- El logo se cambia buscando en los ficheros del MVP el marcado exacto del símbolo. Si el MVP lo cambia y deja de coincidir, el build falla en vez de publicar el logo antiguo.
- El código de `pages/` está en inglés, pero las rutas y carpetas del MVP que maneja (`/api/vivo`, `evidencias`, `cliente`…) siguen en español hasta que la tarea T-009 lo renombre.

## Qué cambia respecto al MVP con servidor

- **Los datos son de cada navegador.** Cada visitante tiene su propia copia de la demo, guardada en su navegador.
  La app del cliente y la consola del técnico se sincronizan entre pestañas del mismo navegador, no entre
  dispositivos: un caso abierto desde un móvil no aparece en la consola de otro equipo.
- **La videollamada** solo conecta dos pestañas del mismo navegador.
- **Navegadores sin workers compartidos** (algunos móviles): cada pestaña arranca su propio servidor sobre los
  mismos datos guardados, así que los cambios de otra pestaña se ven al recargar.
- **Sin cabeceras de seguridad propias.** Pages no envía la política de contenido que pone `server.js`.

Para una demo con varios dispositivos de verdad sigue haciendo falta `node mvp/server.js --lan` o un alojamiento con Node.
