// Ayudas compartidas por todas las pruebas end-to-end.
import { Page, expect } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import { CLAVE, Simulador } from './simulador';

/**
 * Todas las pruebas se corren dos veces: con la heladería principal, que vive en
 * la raíz del dominio, y con otra heladería, que vive en /<slug>.
 */
export const CASOS = [
  { modulo: 'principal, en la raíz', slug: 'heladeria', base: '' },
  { modulo: 'otra heladería, en su dirección', slug: 'heladeria-de-prueba', base: '/heladeria-de-prueba' },
] as const;

/**
 * Arma el simulador de Supabase en la página y reemplaza window.open para
 * anotar qué se abrió (WhatsApp) sin abrir nada de verdad.
 */
export async function preparar(page: Page, sim = new Simulador()): Promise<Simulador> {
  await sim.instalar(page);
  await page.exposeFunction('__anotar', (evento: string) => {
    sim.eventos.push(evento);
  });
  await page.addInitScript(() => {
    const w = window as any;
    w.__aperturas = [];
    window.open = (url?: string | URL) => {
      w.__aperturas.push(String(url));
      w.__anotar?.('whatsapp');
      return null;
    };
  });
  return sim;
}

/** Links que la página intentó abrir con window.open. */
export function aperturas(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as any).__aperturas as string[]);
}

/** Crea al dueño del negocio e ingresa al panel con email y contraseña. */
export async function ingresar(page: Page, sim: Simulador, slug: string, email = `dueno-${slug}@ejemplo.test`) {
  const dueno = sim.usuarios.find((u) => u.email === email) ?? sim.crearUsuario(email, slug);
  const base = CASOS.find((c) => c.slug === slug)?.base ?? `/${slug}`;
  await page.goto(`${base}/admin`);
  await expect(page).toHaveURL(new RegExp(`${base}/admin/ingresar`));
  await page.locator('#email').fill(dueno.email);
  await page.locator('#clave').fill(dueno.clave);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.locator('.barra__titulo')).toContainText(sim.negocio(slug).nombre);
  return dueno;
}

/** Navega dentro del panel con el menú (sin recargar: la sesión queda en memoria). */
export async function irA(page: Page, seccion: string): Promise<void> {
  await page.locator('nav.menu').getByRole('link', { name: seccion, exact: true }).click();
}

/** La página no tiene que desbordar a lo ancho en el celular. */
export async function sinDesborde(page: Page): Promise<void> {
  const [ancho, pantalla] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(ancho, 'la página desborda a lo ancho').toBeLessThanOrEqual(pantalla + 1);
}

/** Fecha de mañana en formato aaaa-mm-dd. */
export function manana(): string {
  const d = new Date(Date.now() + 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Luminancia relativa (0 negro, 1 blanco) de un color CSS 'rgb(r, g, b)'. */
export function luminancia(color: string): number {
  const [r, g, b] = (color.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number);
  const canal = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

/** Color de texto y de fondo que se ven en el sitio público. */
export async function coloresDelSitio(page: Page): Promise<{ texto: number; fondo: number; modo: string | null }> {
  const sitio = page.locator('.sitio');
  await expect(sitio).toBeVisible();
  const [texto, fondo] = await sitio.evaluate((e) => {
    const titulo = e.querySelector('h1') ?? e;
    return [getComputedStyle(titulo).color, getComputedStyle(e).getPropertyValue('--fondo').trim()];
  });
  // --fondo viene como '#rrggbb': se pasa a 'rgb(r, g, b)' para medirlo igual.
  const rgb = /^#[0-9a-f]{6}$/i.test(fondo)
    ? `rgb(${parseInt(fondo.slice(1, 3), 16)}, ${parseInt(fondo.slice(3, 5), 16)}, ${parseInt(fondo.slice(5, 7), 16)})`
    : fondo;
  return { texto: luminancia(texto), fondo: luminancia(rgb), modo: await sitio.getAttribute('data-fondo') };
}

/**
 * Genera un PNG liso (sin fotos reales): sirve para probar la subida de
 * imágenes y que se achiquen a 1600 px antes de subirlas.
 */
export function imagenPng(ancho: number, alto: number, [r, g, b]: [number, number, number]): Buffer {
  const tabla = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (datos: Buffer) => {
    let c = 0xffffffff;
    for (const byte of datos) c = tabla[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const bloque = (tipo: string, datos: Buffer) => {
    const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
    const largo = Buffer.alloc(4);
    largo.writeUInt32BE(datos.length);
    const suma = Buffer.alloc(4);
    suma.writeUInt32BE(crc(cuerpo));
    return Buffer.concat([largo, cuerpo, suma]);
  };
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
  cabecera.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB
  const fila = Buffer.alloc(1 + ancho * 3);
  for (let x = 0; x < ancho; x++) fila.set([r, g, b], 1 + x * 3);
  const pixeles = Buffer.concat(Array.from({ length: alto }, () => fila));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(pixeles)),
    bloque('IEND', Buffer.alloc(0)),
  ]);
}

/** Ancho y alto reales de una imagen guardada en el Storage simulado. */
export async function medidasDe(page: Page, sim: Simulador, ruta: string): Promise<{ ancho: number; alto: number; tipo: string }> {
  const archivo = sim.archivos.get(ruta);
  if (!archivo) throw new Error(`No se subió ${ruta}`);
  const medidas = await page.evaluate(
    async ({ base64, tipo }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const imagen = await createImageBitmap(new Blob([bytes], { type: tipo }));
      return { ancho: imagen.width, alto: imagen.height };
    },
    { base64: archivo.cuerpo.toString('base64'), tipo: archivo.tipo },
  );
  return { ...medidas, tipo: archivo.tipo };
}

export { CLAVE };
