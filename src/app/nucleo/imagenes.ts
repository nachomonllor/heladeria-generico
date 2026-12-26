import { tr } from '../idiomas/idioma';
// Achica las fotos EN EL NAVEGADOR antes de subirlas: máximo 1600 px de lado
// y formato WebP. Así una foto de 8 MB del celular sube como ~200 kB.
import { rgbAHex } from './color';

export interface ImagenLista {
  /** La imagen ya achicada, lista para subir. */
  blob: Blob;
  /** Color promedio de la imagen (se usa para decidir si los textos van claros). */
  tono: string;
  ancho: number;
  alto: number;
}

/** Carga un archivo de imagen en un elemento <img>. */
function cargar(archivo: Blob): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolver(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rechazar(new Error(tr('No se pudo leer esa imagen. Probá con otra foto (JPG o PNG).')));
    };
    img.src = url;
  });
}

/**
 * Achica una imagen a `maximo` píxeles de lado (por defecto 1600) y la pasa a WebP.
 * Si el navegador no sabe generar WebP, queda en JPG.
 */
export async function achicarImagen(archivo: Blob, maximo = 1600, calidad = 0.82): Promise<ImagenLista> {
  if (!archivo.type.startsWith('image/')) {
    throw new Error(tr('Ese archivo no es una imagen. Elegí una foto.'));
  }
  const img = await cargar(archivo);
  const escala = Math.min(1, maximo / Math.max(img.naturalWidth, img.naturalHeight));
  const ancho = Math.max(1, Math.round(img.naturalWidth * escala));
  const alto = Math.max(1, Math.round(img.naturalHeight * escala));

  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error(tr('Este navegador no puede preparar la imagen.'));
  ctx.drawImage(img, 0, 0, ancho, alto);

  const aBlob = (tipo: string) => new Promise<Blob | null>((r) => lienzo.toBlob((b) => r(b), tipo, calidad));
  let blob = await aBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await aBlob('image/jpeg');
  if (!blob) throw new Error(tr('No se pudo preparar la imagen.'));

  return { blob, tono: tonoPromedio(img), ancho, alto };
}

/**
 * Prepara un favicon: recorta el centro en un cuadrado y lo achica a 128 px.
 * Queda en PNG para conservar el fondo transparente.
 */
export async function prepararFavicon(archivo: Blob): Promise<Blob> {
  if (!archivo.type.startsWith('image/')) {
    throw new Error(tr('Ese archivo no es una imagen. Elegí una foto.'));
  }
  const img = await cargar(archivo);
  const lado = Math.min(img.naturalWidth, img.naturalHeight);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 128;
  const ctx = lienzo.getContext('2d');
  if (!ctx || !lado) throw new Error(tr('No se pudo leer esa imagen. Probá con otra (JPG o PNG).'));
  ctx.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, 128, 128);
  const blob = await new Promise<Blob | null>((r) => lienzo.toBlob((b) => r(b), 'image/png'));
  if (!blob) throw new Error(tr('No se pudo preparar la imagen.'));
  return blob;
}

/** Color promedio de una imagen (la dibuja en 8 x 8 píxeles y promedia). */
function tonoPromedio(img: HTMLImageElement): string {
  try {
    const lienzo = document.createElement('canvas');
    lienzo.width = 8;
    lienzo.height = 8;
    const ctx = lienzo.getContext('2d');
    if (!ctx) return '#888888';
    ctx.drawImage(img, 0, 0, 8, 8);
    const datos = ctx.getImageData(0, 0, 8, 8).data;
    let r = 0;
    let g = 0;
    let b = 0;
    for (let i = 0; i < datos.length; i += 4) {
      r += datos[i];
      g += datos[i + 1];
      b += datos[i + 2];
    }
    const pixeles = datos.length / 4;
    return rgbAHex({ r: r / pixeles, g: g / pixeles, b: b / pixeles });
  } catch {
    return '#888888';
  }
}
