import { Injectable, signal } from '@angular/core';

const CLAVE = 'lectura';

/**
 * Cómo prefiere leer la página cada persona: letra más grande y más contraste.
 * Queda guardado en su navegador; no se manda a ningún lado.
 */
@Injectable({ providedIn: 'root' })
export class Lectura {
  readonly letraGrande = signal(false);
  readonly masContraste = signal(false);

  constructor() {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
      this.letraGrande.set(guardado?.letraGrande === true);
      this.masContraste.set(guardado?.masContraste === true);
    } catch {
      // Sin nada guardado: la página se ve como siempre.
    }
  }

  cambiarLetra(): void {
    this.letraGrande.update((v) => !v);
    this.guardar();
  }

  cambiarContraste(): void {
    this.masContraste.update((v) => !v);
    this.guardar();
  }

  private guardar(): void {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ letraGrande: this.letraGrande(), masContraste: this.masContraste() }));
    } catch {
      // No se pudo guardar: vale igual mientras la página esté abierta.
    }
  }
}
