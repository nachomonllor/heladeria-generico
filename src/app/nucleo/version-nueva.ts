import { NavigationError } from '@angular/router';

const CLAVE = 'recarga-por-version';
/** Si vuelve a fallar enseguida, no es por una versión nueva: no se recarga en bucle. */
const PAUSA = 20_000;

/** ¿Falló porque el archivo de esa pantalla ya no existe (se publicó otra versión)? */
export function esArchivoViejo(error: unknown): boolean {
  const texto = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|importing a module script failed|module script|ChunkLoadError/i.test(texto);
}

/**
 * Si se publica una versión nueva mientras alguien tiene la página abierta, las
 * pantallas que todavía no abrió ya no están en el servidor y el botón parecía
 * muerto. En ese caso se carga la dirección de nuevo, ya con la versión actual.
 */
export function recuperarNavegacion(error: NavigationError): void {
  if (!esArchivoViejo(error.error)) return;
  try {
    if (Date.now() - Number(sessionStorage.getItem(CLAVE) ?? 0) < PAUSA) return;
    sessionStorage.setItem(CLAVE, String(Date.now()));
  } catch {
    return; // Sin sessionStorage no hay cómo evitar un bucle: mejor no recargar.
  }
  location.assign(error.url);
}
