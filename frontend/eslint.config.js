// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const prettier = require('eslint-config-prettier');

// Reglas que la librería `ui` impone a las aplicaciones. El archivo es de la
// librería (tarea T-002): ahí va la regla que prohíbe importar `primeng`
// fuera de `ui`. Para añadirla no hay que tocar este archivo.
const reglasAplicaciones = require('./projects/ui/eslint/reglas-aplicaciones.js');

const APLICACIONES = ['cliente', 'tecnico', 'panel'];

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      // El prefijo de los selectores lo fija el eslint.config.js de cada
      // proyecto: `ig` en la librería y `app` en las aplicaciones.
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
  ...reglasAplicaciones.map((bloque) => ({
    ...bloque,
    files: APLICACIONES.map((aplicacion) => `projects/${aplicacion}/**/*.ts`),
  })),
  // Siempre al final: apaga las reglas de estilo que chocan con Prettier.
  prettier,
]);
