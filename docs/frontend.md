# Frontend

Angular 21 con PrimeNG 21, en un único workspace con varias aplicaciones y una librería de componentes propia.

## Estructura

```
frontend/
  angular.json, package.json…   configuración del workspace (tarea T-001)
  projects/
    ui/        librería: capa de estilos y componentes sobre PrimeNG (T-002)
    customer/     app del cliente (T-030)
    technician/   consola del técnico (T-031)
    panel/        panel (T-032)
```

**Renombrado pendiente (T-009).** `customer` y `technician` son los nombres destino, según el glosario de [convenciones.md](convenciones.md#glosario-de-nombres). Hoy las carpetas y los proyectos de `angular.json` se llaman `cliente` y `tecnico`, como los dejó T-001, y dentro de `frontend/` quedan otros nombres en español (`marca.ts`, `<ig-marca />`, `reglas-aplicaciones.js`): los de la librería `ui` los pasa a inglés T-002 y lo que quede, T-009. Hasta que T-009 se fusione, los comandos usan los nombres actuales (`ng serve cliente`); las tareas T-030 y T-031 empiezan después de T-009, ya con los nombres nuevos.

La tarea T-001 crea el workspace **con los cuatro proyectos ya registrados**, aunque vacíos. Así las tareas de cada aplicación trabajan solo dentro de su carpeta y nadie más toca `angular.json` ni `package.json`.

## La librería `ui`

Es la carpeta de componentes basados en PrimeNG. Tiene dos partes:

1. **Tema propio.** Un preset de PrimeNG con los tokens de diseño de la marca (colores, tipografía, radios, espaciados), más los estilos globales. Punto de partida: `mvp/public/comun/base.css`, que ya define la paleta, los niveles (N1, N2, N3), los estados y las prioridades.
2. **Componentes propios.** Envuelven a los de PrimeNG y fijan cómo se usan aquí. Dos tipos:
   - **Básicos:** botón, campo, selector, diálogo, tabla, aviso, chip… Una API más pequeña que la de PrimeNG, con las variantes que usa el producto y ninguna más.
   - **De dominio:** los que el MVP ya tiene en `mvp/public/comun/nucleo.js`: chip de estado, de prioridad, de nivel y de canal, miniatura y visor de evidencias, cuerpo de un artículo, valoración con estrellas.

### Reglas

- **Las aplicaciones no importan nada de `primeng`.** Solo de la librería `ui`. Si falta un componente, se añade a `ui`. Una regla de lint lo comprueba (parte de T-002).
- **Los estilos de marca viven en `ui`.** Una aplicación no redefine colores ni tipografías; como mucho, la maquetación de sus propias pantallas.
- **Sin estilos sobre las clases internas de PrimeNG** fuera de `ui`. Si hay que ajustar un componente, se hace en el tema o en el envoltorio.
- **Accesibilidad:** cada componente se entrega navegable con teclado y con sus etiquetas. El MVP ya lo cuida (`aria-label`, `role`, foco al abrir un diálogo).

## Convenciones de Angular

- Componentes independientes (*standalone*), señales para el estado y detección de cambios `OnPush`.
- Sintaxis de control de flujo de las plantillas (`@if`, `@for`).
- Rutas con carga diferida por pantalla.
- Acceso a datos en servicios por recurso (`CasesApi`, `KnowledgeApi`…), generados o escritos a partir de `contracts/`.
- Prefijo de los selectores de la librería: propuesto `ig-` (ver [decisiones.md](decisiones.md)). Los componentes de las aplicaciones usan `app-`.

## Opciones del workspace

Fijadas en T-001 con la ayuda de la versión instalada delante (`ng new --help`, `ng generate application --help`, `ng generate library --help`, `ng test --help`) y los tipos de PrimeNG 21. Los comandos del día a día están en [frontend/README.md](../frontend/README.md).

Esta sección describe el workspace tal como lo dejó T-001. Las aplicaciones aparecen con su nombre destino (`customer`, `technician`); los nombres de archivos y selectores que siguen en español (`marca.ts`, `<ig-marca />`, `reglas-aplicaciones.js`) son los que dejó T-001: los renombran T-002 (librería `ui`) y T-009 (lo que quede).

| Tema | Elegido | Por qué |
| --- | --- | --- |
| Versiones | Angular 21.2, PrimeNG 21.1, `@primeuix/themes` 3.1, TypeScript 5.9, Node 24 | Las últimas de la serie 21 al crear el workspace. `@angular/cdk` 21 está instalado porque PrimeNG lo pide |
| Gestor de paquetes | npm, con `package-lock.json` versionado | El que trae Node; sin instalar nada más |
| Constructor de las aplicaciones | `@angular/build:application` (esbuild y Vite) | El que genera Angular 21 por defecto |
| Constructor de la librería | `@angular/build:ng-packagr` | El que genera Angular 21 por defecto |
| Servidor de desarrollo | `@angular/build:dev-server`, con puerto fijo: `customer` 4201, `technician` 4202, `panel` 4203 | Las tres pueden estar arrancadas a la vez y no chocan con el MVP (4600) |
| Pruebas | Vitest con jsdom, mediante `@angular/build:unit-test` | El ejecutor por defecto de Angular 21. No necesita navegador instalado |
| Detección de cambios | Sin zonas (*zoneless*); `zone.js` no está instalado | Es el modo por defecto de las aplicaciones de Angular 21 y encaja con señales y `OnPush` |
| Renderizado | Solo en el navegador, sin SSR | Son aplicaciones con sesión; no hay nada que indexar |
| Estilos | CSS | El tema se define con los tokens de PrimeNG y variables CSS; no hace falta preprocesador |
| Nombres de archivo | Guía de estilo de 2025 (`app.ts`, `marca.ts`) | El valor por defecto de Angular 21 |
| Rutas | Activadas en las tres aplicaciones, sin ninguna ruta todavía | Cada tarea de aplicación añade las suyas con carga diferida |
| Lint | ESLint 10 con `angular-eslint` 21 y `typescript-eslint` 8 (configuración plana) | El lint habitual de Angular. Incluye las reglas de accesibilidad de las plantillas |
| Formato | Prettier 3 (100 columnas, comillas simples); `eslint-config-prettier` evita choques con el lint | Prettier ya viene con el workspace de Angular 21 |
| Telemetría de Angular CLI | Desactivada en `angular.json` | No se envían datos del proyecto |

### Prefijos de los selectores

- Librería `ui`: `ig-` (`<ig-marca />`).
- Aplicaciones: `app-`. Así se distingue a simple vista qué viene de la librería y qué es de la aplicación.

El lint comprueba los dos, y también que todos los componentes usen `OnPush`.

### Cómo consumen las aplicaciones la librería

Importan de `ui` (`import { … } from 'ui'`). En `frontend/tsconfig.json`, `ui` apunta al **código fuente** de la librería (`projects/ui/src/public-api.ts`), no a `dist/ui`:

- No hay que compilar la librería antes de arrancar, compilar o probar una aplicación.
- Un cambio en la librería se ve al momento en la aplicación arrancada.
- `ng build ui` sigue existiendo y se ejecuta con `npm run build`: comprueba que la librería se puede empaquetar por separado.

Solo se importa de la raíz (`ui`), nunca de una ruta interna de `projects/ui`.

### Cómo se configura PrimeNG

PrimeNG 21 se configura con `providePrimeNG({ theme: { preset } })` (de `primeng/config`), y el preset sale de `@primeuix/themes`. Esa llamada está dentro de la librería, en `provideUi()`, que cada aplicación añade a su `app.config.ts`: es el único punto por el que PrimeNG entra en una aplicación.

Por ahora `provideUi()` usa el preset Aura sin cambios y con el modo oscuro desactivado. El preset de solvIA lo define T-002.

### El hueco para la regla de `primeng`

`frontend/eslint.config.js` carga `projects/ui/eslint/reglas-aplicaciones.js` y aplica lo que exporte a los archivos `.ts` de `customer`, `technician` y `panel`. El archivo está dentro de las rutas de T-002 y exporta una lista vacía: T-002 escribe ahí la regla sin tocar la configuración del workspace. Comprobado en T-001 con una regla de prueba: el lint de una aplicación que importa `primeng` falla y el de `ui` no.

## Cómo trabaja cada aplicación sin esperar al backend

Cada aplicación se desarrolla contra los contratos de `contracts/`, con respuestas simuladas mientras el servicio real no exista. Cuando el `Gateway` esté disponible, se cambia la dirección y nada más.

## Qué tiene que hacer cada pantalla

La referencia es el MVP: la pantalla nueva hace lo mismo que la antigua. Cada tarea de aplicación enlaza los archivos concretos. El texto de la interfaz se escribe en frases normales, sin mayúsculas de título y sin jerga.
