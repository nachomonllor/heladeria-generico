import { TrPipe } from '../../idiomas/tr.pipe';
import { Component, computed, inject, signal } from '@angular/core';
import { Item } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Armador } from '../armador/armador';
import { TarjetaItem } from '../tarjeta-item/tarjeta-item';

/** Armar un pote y, abajo, los demás productos agrupados por categoría. */
@Component({
  selector: 'app-pagina-catalogo',
  imports: [TrPipe, Armador, TarjetaItem],
  templateUrl: './pagina-catalogo.html',
  styleUrl: './pagina-catalogo.scss',
})
export class PaginaCatalogo {
  protected readonly actual = inject(NegocioActual);

  /** Categoría elegida ('' = todas). */
  protected readonly categoria = signal('');

  protected readonly categorias = computed(() => {
    const vistas = new Set<string>();
    for (const item of this.actual.productos()) if (item.categoria) vistas.add(item.categoria);
    return [...vistas];
  });

  /** Ítems agrupados por categoría, respetando el orden que eligió el dueño. */
  protected readonly grupos = computed(() => {
    const elegida = this.categoria();
    const grupos: { nombre: string; items: Item[] }[] = [];
    for (const item of this.actual.productos()) {
      if (elegida && item.categoria !== elegida) continue;
      let grupo = grupos.find((g) => g.nombre === item.categoria);
      if (!grupo) grupos.push((grupo = { nombre: item.categoria, items: [] }));
      grupo.items.push(item);
    }
    return grupos;
  });
}
