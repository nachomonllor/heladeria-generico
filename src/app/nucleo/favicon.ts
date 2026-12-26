import { textoSobre } from './color';
import { Negocio } from './modelos';
import { iniciales } from './utilidades';

type DatosFavicon = Pick<Negocio, 'nombre' | 'color_primario' | 'usar_iniciales' | 'logo_url' | 'favicon_url'>;

/**
 * Dirección del ícono de la pestaña, en este orden:
 * 1) el favicon que eligió el dueño, 2) el logo, 3) las iniciales sobre su color.
 */
export function direccionFavicon(n: DatosFavicon): string {
  if (n.favicon_url) return n.favicon_url;
  if (n.logo_url && !n.usar_iniciales) return n.logo_url;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${n.color_primario}"/>` +
    `<text x="32" y="43" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="28" fill="${textoSobre(n.color_primario)}">${iniciales(n.nombre)}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Pone el ícono en la pestaña del navegador. */
export function ponerFavicon(n: DatosFavicon): void {
  const enlace = document.getElementById('icono-del-sitio') as HTMLLinkElement | null;
  if (enlace) enlace.href = direccionFavicon(n);
}
