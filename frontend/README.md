# Frontend de solvIA

Workspace de Angular 21 con PrimeNG 21. Tiene una librería y tres aplicaciones:

| Proyecto  | Qué es                                          | Puerto | Carpeta            |
| --------- | ----------------------------------------------- | ------ | ------------------ |
| `ui`      | Librería de estilos y componentes sobre PrimeNG | —      | `projects/ui`      |
| `cliente` | App del cliente                                 | 4201   | `projects/cliente` |
| `tecnico` | Consola del técnico                             | 4202   | `projects/tecnico` |
| `panel`   | Panel                                           | 4203   | `projects/panel`   |

Ahora mismo cada aplicación solo tiene una pantalla provisional. Las pantallas de verdad llegan con las tareas T-030, T-031 y T-032, y los componentes de la librería con T-002.

El porqué de cada opción (constructor, pruebas, modo sin zonas, lint) está en [docs/frontend.md](../docs/frontend.md).

## Requisitos

- Node.js 24 (probado con la 24.14.0) y npm 11.

## Instalar

Todos los comandos se ejecutan desde `frontend/`.

```bash
npm ci
```

## Arrancar

Cada aplicación arranca en su puerto fijo, con recarga al guardar. Se pueden tener las tres abiertas a la vez, cada una en su terminal.

```bash
npm run start:cliente    # http://localhost:4201
npm run start:tecnico    # http://localhost:4202
npm run start:panel      # http://localhost:4203
```

No hace falta compilar antes la librería `ui`: las aplicaciones la leen del código fuente, y un cambio en `projects/ui` recarga la aplicación que esté arrancada.

## Compilar

```bash
npm run build            # la librería y las tres aplicaciones
npm run build:ui
npm run build:cliente
npm run build:tecnico
npm run build:panel
```

El resultado queda en `dist/<proyecto>`. Las aplicaciones se compilan en modo de producción.

## Probar

Las pruebas se ejecutan una vez y terminan (sin quedarse a la espera de cambios).

```bash
npm test                 # los cuatro proyectos
npm run test:ui
npm run test:cliente
npm run test:tecnico
npm run test:panel
```

Para dejarlas en marcha mientras se trabaja: `npx ng test cliente --watch`.

## Lint y formato

```bash
npm run lint             # los cuatro proyectos
npm run lint:cliente     # uno solo (también lint:ui, lint:tecnico y lint:panel)
npm run format           # da formato a todo con Prettier
npm run format:check     # solo comprueba; no cambia nada
```

## Cómo usa una aplicación la librería

```ts
import { Marca, provideUi } from 'ui';
```

- `provideUi()` va en los `providers` de `src/app/app.config.ts`. Configura PrimeNG y su tema.
- Las aplicaciones **no importan nada de `primeng`**: solo de `ui`. Si falta un componente, se añade a la librería.

## Dónde toca cada tarea

- Cada tarea de aplicación trabaja solo dentro de `projects/<aplicación>`; la de la librería, dentro de `projects/ui`.
- `angular.json`, `package.json`, `tsconfig.json` y `eslint.config.js` son del workspace: no se tocan desde las tareas de aplicación. Si una tarea necesita una dependencia nueva, lo anota en «Necesita de otros».
- Las reglas de lint que la librería impone a las aplicaciones están en `projects/ui/eslint/reglas-aplicaciones.js`. El `eslint.config.js` de la raíz las carga de ahí.

## Crear piezas nuevas

```bash
npx ng generate component <ruta/nombre> --project cliente
```

Los componentes de las aplicaciones llevan el prefijo `app-` y los de la librería, `ig-`. El lint lo comprueba, junto con que todos los componentes usen detección de cambios `OnPush`.

La telemetría de Angular CLI está desactivada en `angular.json`.
