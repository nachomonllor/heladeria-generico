import { region, tr } from '../idiomas/idioma';
import { Item } from './modelos';

// Las reglas de los potes. Tamaño y gustos se eligen por separado y en cualquier
// orden: estas funciones dicen si una combinación se puede servir.

type Gusto = Pick<Item, 'alcanza_gramos'>;
type Tamano = Pick<Item, 'gramos' | 'max_gustos'>;

export function seTermino(gusto: Gusto): boolean {
  return gusto.alcanza_gramos === 0;
}

/** ¿Lo que queda de este gusto alcanza para un pote de ese tamaño? */
export function alcanzaPara(gusto: Gusto, tamano: Tamano): boolean {
  return gusto.alcanza_gramos === null || gusto.alcanza_gramos >= (tamano.gramos ?? 0);
}

/** 250 -> '250 g', 1000 -> '1 kg', 1500 -> '1,5 kg'. */
export function peso(gramos: number): string {
  return gramos < 1000 ? `${gramos} g` : `${(gramos / 1000).toLocaleString(region(), { maximumFractionDigits: 2 })} kg`;
}

/** Cómo se nombra el tamaño: lo que escribió el dueño ('½ kg') o, si no puso nada, el peso. */
export function etiquetaDe(tamano: Pick<Item, 'unidad' | 'gramos'>): string {
  return tr(tamano.unidad) || peso(tamano.gramos ?? 0);
}

/** Los tamaños de menor a mayor, sin repetir el peso. */
export function porPeso<T extends Pick<Item, 'gramos' | 'unidad'>>(tamanos: T[]): T[] {
  const vistos = new Set<number>();
  return [...tamanos]
    .sort((a, b) => (a.gramos ?? 0) - (b.gramos ?? 0))
    .filter((t) => t.gramos !== null && !vistos.has(t.gramos) && !!vistos.add(t.gramos));
}

/** Se terminó, o no alcanza ni para el tamaño más chico. */
export function noQueda(gusto: Gusto, tamanos: Item[]): boolean {
  return seTermino(gusto) || (tamanos.length > 0 && !tamanos.some((t) => alcanzaPara(gusto, t)));
}

/** Lo que hay que avisar de un gusto: '' si hay de sobra. */
export function avisoDeStock(gusto: Gusto, tamanos: Item[]): string {
  if (gusto.alcanza_gramos === null) return '';
  if (noQueda(gusto, tamanos)) return tr('Se terminó');
  const entran = porPeso(tamanos).filter((t) => alcanzaPara(gusto, t));
  // Si alcanza para el más grande, no hay nada que avisar.
  if (entran.length === porPeso(tamanos).length) return '';
  return tr('Queda poco: hasta {x}', { x: etiquetaDe(entran[entran.length - 1]) });
}
