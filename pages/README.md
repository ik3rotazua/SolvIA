# El MVP en GitHub Pages

GitHub Pages solo sirve ficheros y el MVP necesita su servidor de Node. Esta carpeta genera una versión
del MVP en la que **ese mismo servidor corre dentro del navegador**, sin modificar nada de `mvp/`.

```
node pages/build.mjs --base /SolvIA --out _site
node pages/servir.mjs --base /SolvIA
```

El segundo comando lo sirve en <http://localhost:4700/SolvIA/> igual que lo haría Pages. La publicación la hace
sola la action `.github/workflows/pages.yml` al subir a `main` cambios en `mvp/` o en `pages/`.

## Cómo funciona

| Pieza | Qué hace |
| --- | --- |
| `build.mjs` | Copia `mvp/public` anteponiendo la ruta base del sitio, e inyecta `puente.js` en cada página. Copia `mvp/server.js`, `mvp/src` y `mvp/config` a `_srv/` cambiando los módulos de Node por los de `navegador/shims/` |
| `navegador/entrada.js` | Un worker compartido por todas las pestañas: arranca el servidor del MVP y le entrega las peticiones |
| `navegador/puente.js` | En cada página, desvía al worker lo que se pide por `fetch` a `/api/` y `/sim/`, y el WebSocket de `/api/vivo` |
| `navegador/shims/` | Sustitutos de `node:fs`, `node:http`, `node:path`, `node:crypto`… Los datos se guardan en IndexedDB |

## Qué cambia respecto al MVP con servidor

- **Los datos son de cada navegador.** Cada visitante tiene su propia copia de la demo, guardada en su navegador.
  La app del cliente y la consola del técnico se sincronizan entre pestañas del mismo navegador, no entre
  dispositivos: un caso abierto desde un móvil no aparece en la consola de otro equipo.
- **La videollamada** solo conecta dos pestañas del mismo navegador.
- **Navegadores sin workers compartidos** (algunos móviles): cada pestaña arranca su propio servidor sobre los
  mismos datos guardados, así que los cambios de otra pestaña se ven al recargar.
- **Sin cabeceras de seguridad propias.** Pages no envía la política de contenido que pone `server.js`.

Para una demo con varios dispositivos de verdad sigue haciendo falta `node mvp/server.js --lan` o un alojamiento con Node.
