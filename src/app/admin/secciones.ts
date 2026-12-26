import { Clase } from '../nucleo/modelos';

/** Las tres listas que maneja el dueño. Comparten pantalla y ficha: cambian los campos. */
export interface Seccion {
  clase: Clase;
  ruta: string;
  titulo: string;
  /** "Agregar gusto", "Editar tamaño"... */
  singular: string;
  ayuda: string;
  ejemploVacio: string;
}

export const SECCIONES: Record<Clase, Seccion> = {
  gusto: {
    clase: 'gusto', ruta: 'admin/gustos', titulo: 'Gustos', singular: 'gusto',
    ayuda: 'Tocá cuánto te queda de cada uno. Se guarda solo y al instante se ve en tu página.',
    ejemploVacio: 'Todavía no cargaste ningún gusto.',
  },
  tamano: {
    clase: 'tamano', ruta: 'admin/tamanos', titulo: 'Tamaños', singular: 'tamaño',
    ayuda: 'Los potes que vendés, con su precio y cuántos gustos entran. Valen para todos los gustos.',
    ejemploVacio: 'Todavía no cargaste ningún tamaño.',
  },
  producto: {
    clase: 'producto', ruta: 'admin/items', titulo: 'Otros productos', singular: 'producto',
    ayuda: 'Lo que se pide suelto, sin elegir gustos: postres, tortas, bombones, cucuruchos.',
    ejemploVacio: 'Todavía no cargaste ningún producto.',
  },
};
