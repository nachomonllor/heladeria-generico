import { signal } from '@angular/core';

export type Idioma = 'es' | 'en' | 'fr' | 'pt';

/** Texto en español -> texto en el idioma del archivo. */
export type Diccionario = Record<string, string>;

/** Un archivo de idioma: los textos y las palabras sueltas para traducir horarios. */
export interface Traduccion {
  textos: Diccionario;
  horarios: Diccionario;
}

export const IDIOMAS: { id: Idioma; nombre: string }[] = [
  { id: 'es', nombre: 'Español' },
  { id: 'en', nombre: 'English' },
  { id: 'fr', nombre: 'Français' },
  { id: 'pt', nombre: 'Português' },
];

/** Cómo se escriben las fechas y los números en cada idioma. */
const REGIONES: Record<Idioma, string> = { es: 'es-AR', en: 'en-GB', fr: 'fr-FR', pt: 'pt-BR' };

/** Cada idioma se baja solo si se usa: en español no se descarga nada de más. */
const ARCHIVOS: Record<Exclude<Idioma, 'es'>, () => Promise<{ default: Traduccion }>> = {
  en: () => import('./en'),
  fr: () => import('./fr'),
  pt: () => import('./pt'),
};

const VACIA: Traduccion = { textos: {}, horarios: {} };
const estado = signal<{ idioma: Idioma } & Traduccion>({ idioma: 'es', ...VACIA });

export const idiomaActual = (): Idioma => estado().idioma;
export const region = (): string => REGIONES[estado().idioma];

/** Cambia el idioma de toda la página. Si no se pudo bajar el archivo, tira error y queda el de antes. */
export async function usarIdioma(idioma: Idioma): Promise<void> {
  const traduccion = idioma === 'es' ? VACIA : (await ARCHIVOS[idioma]()).default;
  estado.set({ idioma, ...traduccion });
  document.documentElement.lang = idioma === 'es' ? 'es-AR' : idioma;
}

export type Datos = Record<string, string | number>;

/**
 * Traduce un texto. La clave es el texto en español, así el código se lee solo:
 *   tr('Hasta {n} gustos', { n: 3 })
 * Lo que no está en el diccionario (un gusto inventado por el dueño) queda igual.
 */
export function tr(texto: string, datos?: Datos): string {
  let salida = traducido(estado().textos, texto) ?? texto;
  if (datos) for (const [clave, valor] of Object.entries(datos)) salida = salida.replaceAll(`{${clave}}`, String(valor));
  return salida;
}

/** ¿Hay traducción para este texto? En español no hace falta ninguna. */
export function seTraduce(texto: string): boolean {
  return estado().idioma === 'es' || !texto.trim() || traducido(estado().textos, texto) !== undefined;
}

function traducido(textos: Diccionario, texto: string): string | undefined {
  const clave = texto?.trim();
  return Object.hasOwn(textos, clave) ? textos[clave] : undefined;
}

/**
 * Horarios: "Lunes a jueves", "9 a 13 y 16 a 20 h". Se traducen palabra por
 * palabra, y solo si se entienden todas; si no, queda como lo escribió el dueño.
 */
export function trHorario(texto: string): string {
  const { idioma, horarios } = estado();
  if (idioma === 'es') return texto;
  let entendido = true;
  const salida = texto.replace(/\p{L}+/gu, (palabra) => {
    const traducida = horarios[palabra.toLowerCase()];
    if (traducida === undefined) entendido = false;
    return traducida ?? palabra;
  }).replace(/\s+/g, ' ').trim();
  return entendido ? salida.charAt(0).toUpperCase() + salida.slice(1) : texto;
}
