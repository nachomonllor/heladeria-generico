import { TrPipe } from '../../idiomas/tr.pipe';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PrecioPipe } from '../../compartido/precio.pipe';
import { Carrito } from '../../nucleo/carrito';
import { Item } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';

/** Renglón del menú: nombre, descripción, precio y "Agregar" (o "Armar" si es un tamaño). */
@Component({
  selector: 'app-tarjeta-item',
  imports: [TrPipe, PrecioPipe, RouterLink],
  templateUrl: './tarjeta-item.html',
  styleUrl: './tarjeta-item.scss',
})
export class TarjetaItem {
  protected readonly actual = inject(NegocioActual);
  protected readonly carrito = inject(Carrito);

  readonly item = input.required<Item>();

  protected readonly cantidad = computed(() => this.carrito.cantidad(this.item().id));
  protected readonly conPrecio = computed(() => !!this.actual.negocio()?.mostrar_precios && this.item().precio !== null);
}
