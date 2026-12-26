/**
 * Arma un .zip en el navegador, sin librerías. No comprime: las fotos ya vienen
 * comprimidas y así es más simple. Los nombres van en UTF-8 (acentos y eñes).
 */
export interface ArchivoZip {
  /** Con carpetas: 'Fotos/Menu/Chocolate.jpg'. */
  ruta: string;
  contenido: Uint8Array | string;
}

const TABLA = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(datos: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of datos) c = TABLA[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Números en el orden de bytes que pide el formato: [valor, cantidad de bytes]. */
function bytes(...campos: [number, 2 | 4][]): Uint8Array {
  const salida = new Uint8Array(campos.reduce((s, [, largo]) => s + largo, 0));
  const vista = new DataView(salida.buffer);
  let i = 0;
  for (const [valor, largo] of campos) {
    if (largo === 2) vista.setUint16(i, valor, true);
    else vista.setUint32(i, valor, true);
    i += largo;
  }
  return salida;
}

export function armarZip(archivos: ArchivoZip[], ahora = new Date()): Uint8Array {
  const codificar = new TextEncoder();
  const hora = (ahora.getHours() << 11) | (ahora.getMinutes() << 5) | (ahora.getSeconds() >> 1);
  const fecha = ((ahora.getFullYear() - 1980) << 9) | ((ahora.getMonth() + 1) << 5) | ahora.getDate();
  const partes: Uint8Array[] = [];
  const indice: Uint8Array[] = [];
  let posicion = 0;

  for (const archivo of archivos) {
    const nombre = codificar.encode(archivo.ruta);
    const datos = typeof archivo.contenido === 'string' ? codificar.encode(archivo.contenido) : archivo.contenido;
    // versión, UTF-8, sin compresión, hora, fecha, control, tamaños, nombre, extra
    const comunes: [number, 2 | 4][] = [
      [20, 2], [0x0800, 2], [0, 2], [hora, 2], [fecha, 2],
      [crc32(datos), 4], [datos.length, 4], [datos.length, 4], [nombre.length, 2], [0, 2],
    ];
    const local = bytes([0x04034b50, 4], ...comunes);
    partes.push(local, nombre, datos);
    indice.push(bytes([0x02014b50, 4], [20, 2], ...comunes, [0, 2], [0, 2], [0, 2], [0, 4], [posicion, 4]), nombre);
    posicion += local.length + nombre.length + datos.length;
  }

  const largoIndice = indice.reduce((s, p) => s + p.length, 0);
  const cierre = bytes(
    [0x06054b50, 4], [0, 2], [0, 2], [archivos.length, 2], [archivos.length, 2], [largoIndice, 4], [posicion, 4], [0, 2],
  );
  const salida = new Uint8Array(posicion + largoIndice + cierre.length);
  let i = 0;
  for (const parte of [...partes, ...indice, cierre]) {
    salida.set(parte, i);
    i += parte.length;
  }
  return salida;
}
