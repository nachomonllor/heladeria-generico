import { TrPipe } from '../../idiomas/tr.pipe';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Lectura } from '../../nucleo/lectura';

/** Botón "Aa" del encabezado: agranda la letra y sube el contraste. */
@Component({
  selector: 'app-boton-lectura',
  imports: [TrPipe],
  templateUrl: './boton-lectura.html',
  styleUrl: './boton-lectura.scss',
  host: {
    '(document:click)': 'alTocar($event)',
    '(keydown.escape)': 'cerrar()',
    '(focusout)': 'alSalir($event)',
  },
})
export class BotonLectura {
  protected readonly lectura = inject(Lectura);
  protected readonly abierto = signal(false);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly boton = viewChild.required<ElementRef<HTMLButtonElement>>('boton');

  protected cerrar(): void {
    if (!this.abierto()) return;
    this.abierto.set(false);
    this.boton().nativeElement.focus();
  }

  /** Tocar afuera lo cierra. */
  protected alTocar(evento: Event): void {
    if (!this.elemento.nativeElement.contains(evento.target as Node)) this.abierto.set(false);
  }

  /** Con el teclado, al pasar a otra parte de la página también se cierra. */
  protected alSalir(evento: FocusEvent): void {
    const destino = evento.relatedTarget as Node | null;
    if (destino && !this.elemento.nativeElement.contains(destino)) this.abierto.set(false);
  }
}
