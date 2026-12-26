import { Injectable } from '@angular/core';

/** Zona aproximada de la conexión. Sin IP: ni se guarda ni pasa por la base. */
export interface Zona {
  ciudad?: string;
  region?: string;
  lat?: number;
  lon?: number;
}

const DIRECCION = 'https://get.geojs.io/v1/ip/geo.json';
const CLAVE = 'zona';
/** Si el servicio tarda más que esto, se sigue sin zona. */
const ESPERA = 1500;

/** Dos decimales alcanzan para saber la zona; el dato original no es más preciso que una ciudad. */
function redondear(valor: unknown, maximo: number): number | undefined {
  if (valor === null || valor === undefined || valor === '') return undefined;
  const n = Math.round(Number(valor) * 100) / 100;
  return Number.isFinite(n) && Math.abs(n) <= maximo ? n : undefined;
}

const texto = (valor: unknown) => (typeof valor === 'string' && valor.trim() ? valor.trim().slice(0, 80) : undefined);

/**
 * Pregunta desde qué zona es la conexión (servicio gratuito geojs.io).
 * Una sola consulta por sesión. No pide permiso de ubicación ni usa el GPS: es
 * la zona del proveedor de internet, puede errar por varios kilómetros.
 */
@Injectable({ providedIn: 'root' })
export class Ubicacion {
  private consulta: Promise<Zona> | null = null;

  zona(): Promise<Zona> {
    return (this.consulta ??= this.averiguar());
  }

  private async averiguar(): Promise<Zona> {
    try {
      const guardada = sessionStorage.getItem(CLAVE);
      if (guardada) return JSON.parse(guardada) as Zona;
    } catch {
      // Sin sessionStorage: se consulta igual.
    }
    try {
      const respuesta = await fetch(DIRECCION, { signal: AbortSignal.timeout(ESPERA), credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!respuesta.ok) return {};
      const d = (await respuesta.json()) as Record<string, unknown>;
      const zona: Zona = {
        ciudad: texto(d['city']),
        region: texto(d['region']),
        lat: redondear(d['latitude'], 90),
        lon: redondear(d['longitude'], 180),
      };
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify(zona));
      } catch {
        // No pasa nada: queda en memoria.
      }
      return zona;
    } catch {
      return {};
    }
  }
}
