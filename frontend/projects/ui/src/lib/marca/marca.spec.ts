import { TestBed } from '@angular/core/testing';

import { Marca } from './marca';

describe('Marca', () => {
  it('escribe el nombre del producto', async () => {
    const fixture = TestBed.createComponent(Marca);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toBe('solvIA');
  });
});
