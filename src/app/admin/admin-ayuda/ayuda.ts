import { Idioma } from '../../idiomas/idioma';
import { Resultado, crearBuscador } from './buscador';
import { ESPANOL, Lengua } from './lengua';
import { TEMAS, Tema } from './temas';

/** Los temas en otro idioma. Los que falten se ven en español. */
export interface AyudaTraducida {
  lengua: Lengua;
  temas: Record<string, { titulo: string; pasos: string[]; nota?: string; frases: string[] }>;
}

export interface Ayuda {
  temas: Tema[];
  responder: (pregunta: string) => Resultado;
}

const ARCHIVOS: Record<Exclude<Idioma, 'es'>, () => Promise<{ default: AyudaTraducida }>> = {
  en: () => import('./traducciones/en'),
  fr: () => import('./traducciones/fr'),
  pt: () => import('./traducciones/pt'),
};

export const AYUDA_EN_ESPANOL: Ayuda = { temas: TEMAS, responder: crearBuscador(TEMAS, ESPANOL) };

export function armarAyuda({ lengua, temas: traducidos }: AyudaTraducida): Ayuda {
  const temas = TEMAS.map((tema) => ({ ...tema, ...traducidos[tema.id] }));
  return { temas, responder: crearBuscador(temas, lengua) };
}

/** Temas y buscador del idioma pedido. */
export async function cargarAyuda(idioma: Idioma): Promise<Ayuda> {
  return idioma === 'es' ? AYUDA_EN_ESPANOL : armarAyuda((await ARCHIVOS[idioma]()).default);
}
