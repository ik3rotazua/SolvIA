import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Nombre del producto, escrito como manda design.md: `solvIA`.
 *
 * Provisional: es el componente mínimo con el que T-001 comprueba que las
 * aplicaciones consumen la librería. El símbolo y los estilos de marca los
 * añade T-002.
 */
@Component({
  selector: 'ig-marca',
  template: `<span class="ig-marca">solvIA</span>`,
  styles: `
    .ig-marca {
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Marca {}
