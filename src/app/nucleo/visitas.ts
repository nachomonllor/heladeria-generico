import { Injectable, inject } from '@angular/core';
import { OrigenVisita } from './modelos';
import { Autenticacion, Repositorio } from './repositorio';
import { Ubicacion } from './ubicacion';

/**
 * Registro de visitas SIN datos personales.
 * Solo se guarda: negocio, página, de dónde llegó (Google, Instagram...) y si
 * es un celular. También la zona aproximada (ver ubicacion.ts). Nunca se guarda la IP,
 * ni el user agent, ni nada que identifique a alguien.
 */
@Injectable({ providedIn: 'root' })
export class Visitas {
  private readonly repo = inject(Repositorio);
  private readonly auth = inject(Autenticacion);
  private readonly ubicacion = inject(Ubicacion);
  /** Páginas ya contadas en esta sesión (plan B si no hay sessionStorage). */
  private readonly contadas = new Set<string>();

  /**
   * Cuenta una visita a una página del sitio público.
   * - Una sola vez por página por sesión.
   * - No cuenta el panel (/admin) ni las visitas del dueño de ese negocio.
   */
  async registrar(negocioId: string, ruta: string): Promise<void> {
    const pagina = ruta.split('?')[0].split('#')[0] || '/';
    if (pagina.includes('/admin')) return;

    await this.auth.listo();
    // Se saltea solo al dueño de ESTE negocio. Antes se salteaba a cualquiera
    // con sesión abierta, y como el proyecto de Supabase comparte usuarios con
    // otras apps, una sesión vieja alcanzaba para no contar la visita.
    if (this.auth.usuario() && (await this.repo.esAdmin(negocioId).catch(() => false))) return;

    const clave = `visita:${negocioId}:${pagina}`;
    if (this.yaContada(clave)) return;
    this.contadas.add(clave);

    // Al cerrarse la página se corta la consulta de la zona, y sin esta espera la
    // visita quedaría marcada como contada sin haberse guardado. En una página que
    // se está cerrando, el temporizador no llega a cumplirse.
    const zona = await this.ubicacion.zona();
    await new Promise((seguir) => setTimeout(seguir, 100));
    this.marcar(clave);
    await this.repo.registrarVisita({
      negocio_id: negocioId,
      ruta: pagina.slice(0, 200),
      origen: this.origen(),
      celular: esCelular(),
      ...zona,
    });
  }

  private yaContada(clave: string): boolean {
    if (this.contadas.has(clave)) return true;
    try {
      return sessionStorage.getItem(clave) === '1';
    } catch {
      return false;
    }
  }

  private marcar(clave: string): void {
    try {
      sessionStorage.setItem(clave, '1');
    } catch {
      // Sin sessionStorage (modo privado estricto): alcanza con la memoria.
    }
  }

  /** De dónde llegó la persona, en una de siete categorías. */
  private origen(): OrigenVisita {
    const marca = (new URLSearchParams(location.search).get('utm_source') ?? '').toLowerCase();
    let sitio = '';
    try {
      sitio = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
    } catch {
      sitio = '';
    }
    const pista = `${marca} ${sitio}`;
    if (/instagram/.test(pista)) return 'Instagram';
    if (/facebook|fb\.|fbclid/.test(pista) || /\bfb\b/.test(marca)) return 'Facebook';
    if (/whatsapp|wa\.me/.test(pista)) return 'WhatsApp';
    if (/google/.test(pista)) return 'Google';
    if (/bing/.test(pista)) return 'Bing';
    if (!sitio || sitio === location.hostname) return marca ? 'Otro sitio' : 'Directo';
    return 'Otro sitio';
  }
}

/** Se calcula en el navegador y solo se guarda el sí o el no. */
export function esCelular(): boolean {
  const tactil = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent) || (tactil && innerWidth < 820);
}
