---
id: T-001
titulo: Workspace de Angular 21
estado: hecha
area: bases
depende_de: []
rutas:
  - frontend/** (la configuración del workspace y los cuatro proyectos vacíos)
  - docs/frontend.md
rama: tarea/T-001-workspace-angular
---

# T-001 · Workspace de Angular 21

## Objetivo

Crear en `frontend/` el workspace de Angular 21 con los cuatro proyectos ya registrados y vacíos: la librería `ui` y las aplicaciones `cliente`, `tecnico` y `panel`. Después de esta tarea, nadie más debería tener que tocar `angular.json` ni `package.json`.

## Alcance

- Workspace con Angular 21 y PrimeNG 21 instalados, con las opciones de andamiaje decididas con la documentación de la versión delante (constructor, ejecutor de pruebas, modo sin zonas).
- Proyectos `ui` (librería), `cliente`, `tecnico` y `panel` (aplicaciones), cada uno con una pantalla mínima que arranca.
- Las tres aplicaciones consumen la librería `ui` desde el propio workspace.
- Lint y formato configurados para todo el workspace, con el hueco para la regla que prohíbe importar `primeng` fuera de `ui` (la regla la escribe T-002).
- Comandos de arranque, compilación y pruebas por proyecto, anotados en `frontend/README.md`.
- Anotar en `docs/frontend.md` las opciones elegidas.

Fuera de alcance:

- El tema y los componentes de la librería (T-002).
- Las pantallas de cada aplicación (T-030 a T-032).

## Referencia en el MVP

- `mvp/public/`: las tres pantallas que se convertirán en aplicaciones.

## Hecho cuando

- [x] Las tres aplicaciones compilan y arrancan, cada una en su puerto.
- [x] La librería `ui` compila y las aplicaciones la importan.
- [x] Lint y pruebas pasan en los cuatro proyectos.
- [x] `frontend/README.md` explica cómo arrancar, compilar y probar.

## Necesita de otros

- **T-002** escribe la regla que prohíbe importar `primeng` en `frontend/projects/ui/eslint/reglas-aplicaciones.js` (está dentro de sus rutas). No tiene que tocar `frontend/eslint.config.js`.
- **T-002, T-030, T-031 y T-032:** si alguna necesita una dependencia nueva de npm, hay que tocar `frontend/package.json`, que no está en sus rutas. Que lo anoten en su tarea.
- **Persona que dirige el proyecto:** confirmar el prefijo `app-` para los componentes de las aplicaciones (ver «Notas»). `docs/decisiones.md` solo propone `ig-` para la librería y no está en las rutas de esta tarea.

## Notas

- Workspace creado con `ng new frontend --create-application=false --skip-git --package-manager=npm --ai-config=none --test-runner=vitest`, y los proyectos con `ng generate library ui --prefix=ig` y `ng generate application <nombre> --prefix=app --routing --style=css --zoneless --ssr=false`. Las opciones y su porqué están en `docs/frontend.md`.
- Versiones instaladas: Angular 21.2.27 (CLI y `@angular/build` 21.2.31), PrimeNG 21.1.10, `@primeuix/themes` 3.1.1, `@angular/cdk` 21.2.14, Vitest 4.1.12, jsdom 28.1.0, ESLint 10.16.0, `angular-eslint` 21.4.0, Prettier 3.10.2, TypeScript 5.9.3.
- `ng add angular-eslint` instala por defecto la versión 22, que es para Angular 22. Hay que pedir `angular-eslint@21`.
- Las aplicaciones importan `ui` del código fuente (`paths` de `tsconfig.json` apunta a `projects/ui/src/public-api.ts`), no de `dist/ui`: no hay que compilar la librería antes.
- PrimeNG entra en las aplicaciones solo por `provideUi()`, de la librería. Usa el preset Aura sin cambios hasta que T-002 defina el de solvIA.
- Decisión tomada aquí que no estaba escrita: los componentes de las aplicaciones llevan el prefijo `app-` (el de la librería es `ig-`, como propone `docs/decisiones.md`). Si se prefiere `ig-` en todo, se cambia en `angular.json` y en el `eslint.config.js` de cada aplicación.
- De lo que genera Angular CLI se han quitado `.vscode/mcp.json`, `.vscode/tasks.json` y `.vscode/launch.json`: daban por hecha una sola aplicación, y el primero arrancaba una herramienta externa que nadie ha pedido.
- `npm audit` lista 14 vulnerabilidades (13 moderadas y 1 alta) en las dependencias instaladas. No se ha ejecutado `npm audit fix --force` porque cambia versiones mayores. Queda sin revisar.

## Resultado

**Hecho**

- `frontend/` es un workspace de Angular 21 con PrimeNG 21 y cuatro proyectos: la librería `ui` y las aplicaciones `cliente` (puerto 4201), `tecnico` (4202) y `panel` (4203).
- Cada aplicación tiene una pantalla provisional que pinta `<ig-marca />` y usa `provideUi()`, los dos importados de `ui`.
- La librería exporta `provideUi()` y el componente `Marca`. Los dos son provisionales, para que T-002 los sustituya o amplíe.
- Lint (ESLint con `angular-eslint`) y formato (Prettier) para todo el workspace, con el hueco para la regla de `primeng`.
- `frontend/README.md` con los comandos y `docs/frontend.md` con las opciones elegidas.

**Comprobado** (Windows 11, Node 24.14.0, desde `frontend/`, tras borrar `node_modules` y ejecutar `npm ci`)

- `npm run build`: compilan `ui`, `cliente`, `tecnico` y `panel`. Cada aplicación pesa unos 336 kB sin comprimir, dentro del presupuesto.
- `npm test`: `ui`, 2 pruebas; `cliente`, `tecnico` y `panel`, 3 cada una. Todas pasan, sin modo de espera.
- `npm run lint`: los cuatro proyectos sin errores. `npm run format:check`: sin diferencias.
- `npm run start:cliente`, `start:tecnico` y `start:panel` a la vez: responden con HTTP 200 en 4201, 4202 y 4203. Abiertas en un navegador, las tres muestran «solvIA», su título y el aviso de pantalla provisional, sin errores en la consola y con los estilos de PrimeNG cargados.
- El hueco de la regla: con una regla de prueba en `reglas-aplicaciones.js` y un `import` de `primeng` en `cliente`, `ng lint cliente` falla y `ng lint ui` pasa. La prueba se retiró después.

**No hecho o no comprobado**

- La regla de lint de `primeng`: es de T-002. Solo está el hueco.
- No se ha probado ningún componente visual de PrimeNG (botón, diálogo…), ni en el navegador ni en las pruebas con jsdom. Solo que la configuración y el tema se cargan.
- No se ha probado en otro sistema operativo ni con otra versión de Node.
- Las 14 vulnerabilidades que lista `npm audit` no se han revisado: no se sabe cuáles afectan a lo que se entrega y cuáles solo a las herramientas de desarrollo.

**Cómo se arranca y se prueba**

Desde `frontend/`: `npm ci`, y después `npm run start:cliente` (o `start:tecnico`, `start:panel`), `npm run build`, `npm test` y `npm run lint`. Detalle en `frontend/README.md`.
