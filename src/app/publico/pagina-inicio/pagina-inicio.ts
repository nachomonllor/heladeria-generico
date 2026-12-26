import { TrHorarioPipe, TrPipe } from '../../idiomas/tr.pipe';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Figura } from '../../compartido/figura/figura';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { enlaceMapa } from '../../nucleo/utilidades';
import { TarjetaItem } from '../tarjeta-item/tarjeta-item';

/** Página de inicio del negocio: presentación, destacados, horarios y ubicación. */
@Component({
  selector: 'app-pagina-inicio',
  imports: [TrPipe, TrHorarioPipe, RouterLink, Figura, TarjetaItem],
  templateUrl: './pagina-inicio.html',
  styleUrl: './pagina-inicio.scss',
})
export class PaginaInicio {
  protected readonly actual = inject(NegocioActual);

  /** Hasta seis destacados; si no hay ninguno marcado, los primeros tres. */
  protected readonly destacados = computed(() => {
    // Los gustos no van sueltos: se eligen al armar el pote.
    const items = this.actual.items().filter((i) => i.clase !== 'gusto');
    const marcados = items.filter((i) => i.destacado);
    return (marcados.length ? marcados : items).slice(0, marcados.length ? 6 : 3);
  });

  protected readonly mapa = computed(() => {
    const n = this.actual.negocio();
    return n ? enlaceMapa(n) : '';
  });
}
