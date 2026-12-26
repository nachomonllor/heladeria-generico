import { Pipe, PipeTransform } from '@angular/core';
import { Datos, tr, trHorario } from './idioma';

/** {{ 'Agregar' | tr }}. No es pura: así cambia al instante cuando se elige otro idioma. */
@Pipe({ name: 'tr', pure: false })
export class TrPipe implements PipeTransform {
  transform(texto: string | null | undefined, datos?: Datos): string {
    return texto ? tr(texto, datos) : '';
  }
}

@Pipe({ name: 'trHorario', pure: false })
export class TrHorarioPipe implements PipeTransform {
  transform = trHorario;
}
