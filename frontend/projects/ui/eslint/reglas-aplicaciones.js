// @ts-check

/**
 * Reglas de lint que la librería `ui` impone a las aplicaciones
 * (`cliente`, `tecnico` y `panel`).
 *
 * `frontend/eslint.config.js` carga este archivo y aplica cada bloque solo a
 * los archivos `.ts` de las aplicaciones, así que aquí no hace falta `files`.
 *
 * Hueco preparado por T-001. La regla que prohíbe importar `primeng` fuera de
 * `ui` la escribe T-002 en este archivo, por ejemplo:
 *
 *   {
 *     rules: {
 *       'no-restricted-imports': [
 *         'error',
 *         { patterns: [{ group: ['primeng', 'primeng/*', '@primeuix/*'], message: '…' }] },
 *       ],
 *     },
 *   }
 *
 * @type {import('eslint').Linter.Config[]}
 */
module.exports = [];
