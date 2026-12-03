import { TestBed } from '@angular/core/testing';
import { PrimeNG } from 'primeng/config';

import { provideUi } from './proveedor';

describe('provideUi', () => {
  it('configura PrimeNG con un tema', () => {
    TestBed.configureTestingModule({ providers: [provideUi()] });

    const primeng = TestBed.inject(PrimeNG);

    expect(primeng.theme()?.preset).toBeTruthy();
  });
});
