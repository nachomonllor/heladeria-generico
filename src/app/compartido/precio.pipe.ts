import { Pipe, PipeTransform } from '@angular/core';
import { formatearPrecio } from '../nucleo/utilidades';

/** Muestra un precio con la moneda del negocio: {{ item.precio | precio: negocio.moneda }} */
@Pipe({ name: 'precio' })
export class PrecioPipe implements PipeTransform {
  transform(valor: number | null | undefined, moneda = '$'): string {
    return formatearPrecio(valor, moneda);
  }
}
