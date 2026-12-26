import { BLANCO, TINTA, asegurarContraste, conAlfa, esOscuro, mezclar, textoSobre } from './color';
import { Negocio } from './modelos';

/** Los 12 colores sugeridos para el fondo (claros y oscuros). */
export const COLORES_FONDO: { nombre: string; color: string }[] = [
  { nombre: 'Blanco', color: '#ffffff' },
  { nombre: 'Crema', color: '#fff8f0' },
  { nombre: 'Rosa claro', color: '#fff1f4' },
  { nombre: 'Celeste claro', color: '#eef6fc' },
  { nombre: 'Verde claro', color: '#eef7ee' },
  { nombre: 'Lila claro', color: '#f5f0fb' },
  { nombre: 'Arena', color: '#f3ead9' },
  { nombre: 'Gris claro', color: '#eff1f3' },
  { nombre: 'Azul noche', color: '#16213a' },
  { nombre: 'Verde bosque', color: '#18332a' },
  { nombre: 'Bordó', color: '#3d1522' },
  { nombre: 'Negro', color: '#141416' },
];

/** Los 12 colores sugeridos para botones y detalles. */
export const COLORES_MARCA: { nombre: string; color: string }[] = [
  { nombre: 'Rosa', color: '#b5536c' },
  { nombre: 'Rojo', color: '#c2372d' },
  { nombre: 'Naranja', color: '#d9742b' },
  { nombre: 'Dorado', color: '#c9a227' },
  { nombre: 'Verde', color: '#2f8f46' },
  { nombre: 'Verde agua', color: '#2f8f83' },
  { nombre: 'Celeste', color: '#2a7fa8' },
  { nombre: 'Azul', color: '#2b5fb0' },
  { nombre: 'Violeta', color: '#7a4fa3' },
  { nombre: 'Fucsia', color: '#b83280' },
  { nombre: 'Marrón', color: '#7a5230' },
  { nombre: 'Gris oscuro', color: '#3d4852' },
];

/** Lo que hace falta del negocio para calcular el tema. */
export type DatosDeTema = Pick<
  Negocio,
  'color_primario' | 'fondo_tipo' | 'fondo_color' | 'fondo_imagen_url' | 'fondo_imagen_tono' | 'fondo_ajuste' | 'fondo_suavizado'
>;

export interface Tema {
  /** true cuando el fondo es oscuro y los textos pasan a claros. */
  oscuro: boolean;
  /** Variables CSS para el contenedor del sitio. */
  variables: Record<string, string>;
  /** Estilos de la capa con la imagen de fondo (null si el fondo es un color). */
  imagen: Record<string, string> | null;
  /** Velo que suaviza la imagen (null si el fondo es un color). */
  velo: Record<string, string> | null;
}

/**
 * Calcula el tema del sitio a partir de lo que eligió el dueño.
 * El dueño solo elige "un color" o "una foto": todo lo demás (color de los
 * textos, de las tarjetas, de los bordes) sale de la luminancia del fondo.
 */
export function calcularTema(datos: DatosDeTema): Tema {
  const conImagen = datos.fondo_tipo === 'imagen' && !!datos.fondo_imagen_url;
  let fondo = datos.fondo_color;
  let imagen: Record<string, string> | null = null;
  let velo: Record<string, string> | null = null;

  if (conImagen) {
    // El tono promedio de la foto decide si el velo aclara u oscurece.
    const tono = datos.fondo_imagen_tono ?? datos.fondo_color;
    const colorVelo = esOscuro(tono) ? '#000000' : BLANCO;
    const opacidad = (Math.max(0, Math.min(100, datos.fondo_suavizado)) / 100) * 0.92;
    fondo = mezclar(tono, colorVelo, opacidad);
    const ajustes: Record<string, Record<string, string>> = {
      rellenar: { 'background-size': 'cover', 'background-repeat': 'no-repeat', 'background-position': 'center' },
      mosaico: { 'background-size': '280px auto', 'background-repeat': 'repeat', 'background-position': 'top left' },
      centrar: { 'background-size': 'min(88vw, 720px) auto', 'background-repeat': 'no-repeat', 'background-position': 'center' },
    };
    imagen = { 'background-image': `url("${datos.fondo_imagen_url}")`, 'background-color': tono, ...ajustes[datos.fondo_ajuste] };
    velo = { 'background-color': colorVelo, opacity: String(opacidad) };
  }

  const oscuro = esOscuro(fondo);
  const texto = oscuro ? '#f6f4f1' : TINTA;
  const primario = datos.color_primario;
  // Sobre fondos oscuros el color de marca se aclara si hace falta para que se lea.
  const acento = asegurarContraste(primario, fondo, oscuro ? 4 : 3);

  return {
    oscuro,
    imagen,
    velo,
    variables: {
      '--fondo': fondo,
      '--texto': texto,
      '--texto-suave': conAlfa(texto, oscuro ? 0.74 : 0.68),
      '--superficie': oscuro ? mezclar(fondo, BLANCO, 0.08) : mezclar(fondo, BLANCO, 0.82),
      '--superficie-2': oscuro ? mezclar(fondo, BLANCO, 0.14) : mezclar(fondo, '#000000', 0.04),
      '--borde': conAlfa(texto, oscuro ? 0.2 : 0.13),
      '--primario': primario,
      '--sobre-primario': textoSobre(primario),
      '--acento': acento,
      '--acento-suave': conAlfa(acento, oscuro ? 0.2 : 0.12),
      '--sombra': oscuro ? '0 10px 30px rgba(0, 0, 0, 0.45)' : '0 10px 30px rgba(40, 30, 20, 0.09)',
    },
  };
}

/**
 * El mismo tema con textos bien marcados: fondo liso blanco o negro, sin foto
 * detrás, bordes visibles y el color de la heladería ajustado para que se lea.
 */
export function conMasContraste(tema: Tema): Tema {
  const fondo = tema.oscuro ? '#000000' : BLANCO;
  const texto = tema.oscuro ? BLANCO : '#000000';
  // 7 a 1 es el nivel más exigente de las pautas de accesibilidad (WCAG AAA).
  const color = asegurarContraste(tema.variables['--primario'], fondo, 7);
  return {
    oscuro: tema.oscuro,
    imagen: null,
    velo: null,
    variables: {
      ...tema.variables,
      '--fondo': fondo,
      '--texto': texto,
      '--texto-suave': texto,
      '--superficie': fondo,
      '--superficie-2': fondo,
      '--borde': conAlfa(texto, 0.65),
      '--primario': color,
      '--sobre-primario': fondo,
      '--acento': color,
      '--whatsapp': '#075e2b',
    },
  };
}
