import { idiomaActual } from '../../idiomas/idioma';
import { TrPipe } from '../../idiomas/tr.pipe';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { AYUDA_EN_ESPANOL, Ayuda, cargarAyuda } from './ayuda';
import { Tema } from './temas';

interface Charla {
  pregunta: string;
  tema: Tema | null;
  otros: Tema[];
}

/** Lo que más se pregunta: se ofrece con un toque para el que no quiere escribir. */
const FRECUENTES = ['agotado', 'precio', 'foto', 'ver-pedidos', 'horarios'];

/**
 * Ayuda del panel: el dueño pregunta como le sale y se le muestran los pasos.
 * No usa inteligencia artificial ni servicios de afuera (ver buscador.ts).
 */
@Component({
  selector: 'app-admin-ayuda',
  imports: [TrPipe, FormsModule, RouterLink],
  templateUrl: './admin-ayuda.html',
  styleUrl: './admin-ayuda.scss',
})
export class AdminAyuda {
  protected readonly actual = inject(NegocioActual);
  protected readonly firma = environment.firma;
  private readonly ayuda = signal<Ayuda>(AYUDA_EN_ESPANOL);
  protected readonly temas = computed(() => this.ayuda().temas);
  protected readonly frecuentes = computed(() => FRECUENTES.map((id) => this.temas().find((t) => t.id === id)!));
  protected readonly manual = computed(() => (idiomaActual() === 'es' ? '/manual.pdf' : `/manual-${idiomaActual()}.pdf`));

  protected readonly pregunta = signal('');
  protected readonly charla = signal<Charla[]>([]);
  private readonly final = viewChild<ElementRef<HTMLElement>>('final');

  constructor() {
    // Si no baja, la ayuda queda en español: mejor eso que nada.
    cargarAyuda(idiomaActual()).then((ayuda) => this.ayuda.set(ayuda), () => undefined);
  }

  preguntar(): void {
    const pregunta = this.pregunta().trim();
    if (!pregunta) return;
    this.sumar({ pregunta, ...this.ayuda().responder(pregunta) });
    this.pregunta.set('');
  }

  elegir(tema: Tema): void {
    this.sumar({ pregunta: tema.titulo, tema, otros: [] });
  }

  /** Suma la respuesta y la deja a la vista. */
  private sumar(nueva: Charla): void {
    this.charla.update((lista) => [...lista, nueva]);
    setTimeout(() => this.final()?.nativeElement.scrollIntoView({ block: 'start' }));
  }
}
