import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import Aura from '@primeuix/themes/aura';
import { providePrimeNG } from 'primeng/config';

/**
 * Configura la librería `ui` en una aplicación. Se añade a los `providers`
 * de `app.config.ts`; es el único punto por el que PrimeNG entra en una
 * aplicación.
 *
 * Provisional: usa el preset Aura de PrimeNG tal cual. El preset con los
 * tokens de solvIA (design.md) lo define la tarea T-002.
 */
export function provideUi(): EnvironmentProviders {
  return makeEnvironmentProviders([
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          // La marca no tiene modo oscuro definido: no se sigue el del sistema.
          darkModeSelector: false,
        },
      },
    }),
  ]);
}
