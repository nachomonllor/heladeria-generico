import { tr } from '../idiomas/idioma';
import { Injectable, signal } from '@angular/core';

export interface Aviso {
  texto: string;
  tipo: 'bien' | 'error';
}

/** Cartelitos de "Guardado" o de error que aparecen abajo en el panel. */
@Injectable({ providedIn: 'root' })
export class Avisos {
  readonly actual = signal<Aviso | null>(null);
  private reloj: ReturnType<typeof setTimeout> | null = null;

  bien(texto: string): void {
    this.mostrar({ texto, tipo: 'bien' }, 3500);
  }

  /** Muestra un error. Acepta el Error tal cual lo tira el repositorio. */
  error(problema: unknown, porDefecto = 'Algo salió mal. Probá de nuevo.'): void {
    const texto = problema instanceof Error && problema.message ? problema.message : tr(porDefecto);
    this.mostrar({ texto, tipo: 'error' }, 7000);
  }

  cerrar(): void {
    this.actual.set(null);
  }

  private mostrar(aviso: Aviso, duracion: number): void {
    if (this.reloj) clearTimeout(this.reloj);
    this.actual.set(aviso);
    this.reloj = setTimeout(() => this.actual.set(null), duracion);
  }
}
