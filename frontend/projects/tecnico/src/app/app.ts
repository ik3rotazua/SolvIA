import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Marca } from 'ui';

/**
 * Pantalla provisional: solo comprueba que la aplicación arranca y que usa
 * la librería `ui`. Las pantallas de verdad las construye la tarea T-031.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Marca],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly titulo = 'Consola del técnico';
}
