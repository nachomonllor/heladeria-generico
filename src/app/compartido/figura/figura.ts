import { Component, computed, input } from '@angular/core';

/** Dibujo de línea (48 x 48): un cucurucho. */
const CUCURUCHO =
  'M13 21a11 11 0 1122 0M10.500 21h27M13.500 21L24 45l10.500-24' +
  'M16.500 28l10-7M19.500 35l12-10M31.500 28l-10-7M28.500 35l-12-10';

/**
 * Imagen de relleno hecha con CSS y SVG.
 * Se usa cuando un ítem todavía no tiene foto: NO se usan fotos reales ni
 * descargadas. Los colores salen del color que eligió el dueño.
 */
@Component({
  selector: 'app-figura',
  templateUrl: './figura.html',
  styleUrl: './figura.scss',
})
export class Figura {
  /** Texto del que sale una variación de tono, para que no sean todas iguales. */
  readonly semilla = input('');

  protected readonly trazo = CUCURUCHO;

  /** Giro de color (entre -18 y 18 grados) calculado a partir de la semilla. */
  protected readonly giro = computed(() => {
    let suma = 0;
    for (const letra of this.semilla()) suma = (suma * 31 + letra.charCodeAt(0)) % 997;
    return `${(suma % 37) - 18}deg`;
  });
}
