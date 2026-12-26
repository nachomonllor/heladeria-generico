import { Clase } from '../nucleo/modelos';

// Los textos van en español y se traducen al mostrarlos (ver idiomas/idioma.ts).

/** Las tres listas que maneja el dueño. Comparten pantalla y ficha: cambian los campos. */
export interface Seccion {
  clase: Clase;
  ruta: string;
  titulo: string;
  agregar: string;
  editar: string;
  ayuda: string;
  vacio: string;
}

export const SECCIONES: Record<Clase, Seccion> = {
  gusto: {
    clase: 'gusto', ruta: 'admin/gustos', titulo: 'Gustos', agregar: 'Agregar gusto', editar: 'Editar gusto',
    ayuda: 'Tocá cuánto te queda de cada uno. Se guarda solo y al instante se ve en tu página.',
    vacio: 'Todavía no cargaste ningún gusto. Tocá “Agregar” para empezar.',
  },
  tamano: {
    clase: 'tamano', ruta: 'admin/tamanos', titulo: 'Tamaños', agregar: 'Agregar tamaño', editar: 'Editar tamaño',
    ayuda: 'Los potes que vendés, con su precio y cuántos gustos entran. Valen para todos los gustos.',
    vacio: 'Todavía no cargaste ningún tamaño. Tocá “Agregar” para empezar.',
  },
  producto: {
    clase: 'producto', ruta: 'admin/items', titulo: 'Otros productos', agregar: 'Agregar producto', editar: 'Editar producto',
    ayuda: 'Lo que se pide suelto, sin elegir gustos: postres, tortas, bombones, cucuruchos.',
    vacio: 'Todavía no cargaste ningún producto. Tocá “Agregar” para empezar.',
  },
};
