// Cuentas de color: luminancia, contraste y mezclas.
// Se usan para que los textos pasen a claros solos cuando el fondo es oscuro.

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export const BLANCO = '#ffffff';
export const TINTA = '#1d1b20';

/** '#rrggbb' -> { r, g, b }. Si el color no es válido devuelve blanco. */
export function hexARgb(hex: string): Rgb {
  const limpio = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : 'ffffff';
  return {
    r: parseInt(limpio.slice(0, 2), 16),
    g: parseInt(limpio.slice(2, 4), 16),
    b: parseInt(limpio.slice(4, 6), 16),
  };
}

export function rgbAHex({ r, g, b }: Rgb): string {
  const dos = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${dos(r)}${dos(g)}${dos(b)}`;
}

/** Luminancia relativa (WCAG): 0 = negro, 1 = blanco. */
export function luminancia(hex: string): number {
  const canal = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const { r, g, b } = hexARgb(hex);
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** Contraste entre dos colores (de 1 a 21). */
export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Un fondo es "oscuro" cuando el texto blanco se lee mejor que el texto negro. */
export function esOscuro(hex: string): boolean {
  return contraste(hex, BLANCO) > contraste(hex, TINTA);
}

/** Mezcla dos colores: proporcion 0 = todo a, 1 = todo b. */
export function mezclar(a: string, b: string, proporcion: number): string {
  const p = Math.max(0, Math.min(1, proporcion));
  const ca = hexARgb(a);
  const cb = hexARgb(b);
  return rgbAHex({ r: ca.r + (cb.r - ca.r) * p, g: ca.g + (cb.g - ca.g) * p, b: ca.b + (cb.b - ca.b) * p });
}

/** Color de texto (claro u oscuro) que mejor se lee sobre un fondo. */
export function textoSobre(fondo: string): string {
  return esOscuro(fondo) ? BLANCO : TINTA;
}

/**
 * Aclara u oscurece un color hasta que se distinga del fondo.
 * Sirve para que el color de marca se siga leyendo sobre fondos oscuros.
 */
export function asegurarContraste(color: string, fondo: string, minimo = 3): string {
  const hacia = esOscuro(fondo) ? BLANCO : '#000000';
  let actual = color;
  for (let paso = 0; paso < 10 && contraste(actual, fondo) < minimo; paso++) {
    actual = mezclar(actual, hacia, 0.15);
  }
  return actual;
}

/** Con transparencia: 'rgba(r, g, b, alfa)'. */
export function conAlfa(hex: string, alfa: number): string {
  const { r, g, b } = hexARgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alfa})`;
}
