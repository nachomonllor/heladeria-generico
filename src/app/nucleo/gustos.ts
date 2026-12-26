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
  return gramos < 1000 ? `${gramos} g` : `${(gramos / 1000).toLocaleString('es-AR', { maximumFractionDigits: 2 })} kg`;
}

/** Cómo se nombra el tamaño: lo que escribió el dueño ('½ kg') o, si no puso nada, el peso. */
export function etiquetaDe(tamano: Pick<Item, 'unidad' | 'gramos'>): string {
  return tamano.unidad || peso(tamano.gramos ?? 0);
}

/** Los tamaños de menor a mayor, sin repetir el peso. */
export function porPeso<T extends Pick<Item, 'gramos' | 'unidad'>>(tamanos: T[]): T[] {
  const vistos = new Set<number>();
  return [...tamanos]
    .sort((a, b) => (a.gramos ?? 0) - (b.gramos ?? 0))
    .filter((t) => t.gramos !== null && !vistos.has(t.gramos) && !!vistos.add(t.gramos));
}

/** Lo que hay que avisar de un gusto: '' si hay de sobra. */
export function avisoDeStock(gusto: Gusto, tamanos: Item[]): string {
  if (gusto.alcanza_gramos === null) return '';
  const entran = porPeso(tamanos).filter((t) => alcanzaPara(gusto, t));
  if (seTermino(gusto) || (tamanos.length && !entran.length)) return 'Se terminó';
  // Si alcanza para el más grande, no hay nada que avisar.
  if (entran.length === porPeso(tamanos).length) return '';
  return `Queda poco: hasta ${etiquetaDe(entran[entran.length - 1])}`;
}
