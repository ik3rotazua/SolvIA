import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('se crea', () => {
    const fixture = TestBed.createComponent(App);

    expect(fixture.componentInstance).toBeTruthy();
  });

  it('muestra el título de la aplicación', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;

    expect(pantalla.querySelector('h1')?.textContent).toContain('Consola del técnico');
  });

  it('pinta la marca con el componente de la librería ui', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const pantalla = fixture.nativeElement as HTMLElement;

    expect(pantalla.querySelector('ig-marca')?.textContent).toContain('solvIA');
  });
});
