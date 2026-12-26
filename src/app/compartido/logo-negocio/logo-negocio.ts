import { TrPipe } from '../../idiomas/tr.pipe';
import { Component, computed, input } from '@angular/core';
import { iniciales } from '../../nucleo/utilidades';

/** Logo del negocio: la imagen que subió el dueño o, si no hay, sus iniciales. */
@Component({
  selector: 'app-logo-negocio',
  imports: [TrPipe],
  templateUrl: './logo-negocio.html',
  styleUrl: './logo-negocio.scss',
})
export class LogoNegocio {
  readonly nombre = input.required<string>();
  readonly logoUrl = input<string | null>(null);
  readonly usarIniciales = input(true);
  /** Tamaño en píxeles. */
  readonly tamano = input(44);

  protected readonly letras = computed(() => iniciales(this.nombre()));
  protected readonly conImagen = computed(() => !this.usarIniciales() && !!this.logoUrl());
}
