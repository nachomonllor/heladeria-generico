// APARIENCIA: fondo con color o con imagen, textos claros en fondo oscuro,
// vista previa en vivo y panel siempre claro.
import { expect, test } from '@playwright/test';
import { CASOS, coloresDelSitio, imagenPng, ingresar, irA, luminancia, medidasDe, preparar, sinDesborde } from './ayudas';
import { BUCKET, SUPABASE } from './simulador';

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('fondo con color: sugeridos, cualquier otro color, vista previa y textos claros en fondo oscuro', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      await ingresar(page, sim, slug);
      await irA(page, 'Apariencia');
      const previa = page.locator('[data-prueba="vista-previa"]');
      const guardar = page.getByRole('button', { name: 'Guardar apariencia' });

      // 12 colores sugeridos + selector visual. Nunca se muestran ni se piden códigos de color.
      await expect(page.locator('[data-prueba="colores-fondo"] button')).toHaveCount(12);
      await expect(page.locator('[data-prueba="otro-fondo"]')).toHaveAttribute('type', 'color');
      await expect(page.getByText('Elegir cualquier otro color').first()).toBeVisible();
      await expect(page.locator('.apariencia input[type="text"]')).toHaveCount(0);
      expect(await page.locator('.panel').innerText()).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      await sinDesborde(page);

      // Fondo oscuro sugerido: la vista previa cambia sola, antes de guardar.
      await page.getByRole('button', { name: 'Fondo: Azul noche' }).click();
      await expect(previa).toHaveAttribute('data-fondo', 'oscuro');
      await expect(page.getByText('Fondo oscuro: los textos van en claro.')).toBeVisible();
      const tituloPrevia = await previa.locator('.muestra__titulo').evaluate((e) => getComputedStyle(e).color);
      expect(luminancia(tituloPrevia)).toBeGreaterThan(0.7);
      expect(negocio.fondo_color).not.toBe('#16213a'); // todavía no se guardó nada
      await guardar.click();
      await expect(page.locator('.cartel')).toHaveText('Apariencia guardada. Ya se ve en tu página.');
      expect(negocio).toMatchObject({ fondo_tipo: 'color', fondo_color: '#16213a' });

      // El panel mantiene su paleta clara aunque el sitio sea oscuro.
      const panel = await page.locator('.panel').evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).color]);
      expect(luminancia(panel[0])).toBeGreaterThan(0.85);
      expect(luminancia(panel[1])).toBeLessThan(0.1);

      // En la página pública: fondo oscuro y textos claros.
      await page.goto(`${base}/`);
      let sitio = await coloresDelSitio(page);
      expect(sitio.modo).toBe('oscuro');
      expect(sitio.fondo).toBeLessThan(0.1);
      expect(sitio.texto).toBeGreaterThan(0.7);

      // Fondo claro sugerido: los textos vuelven a oscuros.
      await page.goto(`${base}/admin/apariencia`);
      await page.getByRole('button', { name: 'Fondo: Crema' }).click();
      await expect(previa).toHaveAttribute('data-fondo', 'claro');
      await guardar.click();
      await expect(page.locator('.cartel')).toBeVisible();
      await page.goto(`${base}/`);
      sitio = await coloresDelSitio(page);
      expect(sitio.modo).toBe('claro');
      expect(sitio.fondo).toBeGreaterThan(0.85);
      expect(sitio.texto).toBeLessThan(0.1);

      // "Elegir cualquier otro color" con el selector visual del navegador.
      await page.goto(`${base}/admin/apariencia`);
      await page.locator('[data-prueba="otro-fondo"]').fill('#2b0f3a');
      await expect(previa).toHaveAttribute('data-fondo', 'oscuro');
      await guardar.click();
      await expect(page.locator('.cartel')).toBeVisible();
      expect(negocio.fondo_color).toBe('#2b0f3a');
      await page.goto(`${base}/contacto`);
      sitio = await coloresDelSitio(page);
      expect(sitio.modo).toBe('oscuro');
      expect(sitio.texto).toBeGreaterThan(0.7);

      // Cada cambio de apariencia dejó guardada la versión anterior.
      expect(sim.historial.filter((h) => h.tabla === 'negocios' && h.fila_id === negocio.id)).toHaveLength(3);
    });

    test('fondo con imagen: se achica antes de subir, Rellenar / Mosaico / Centrar y suavizado', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      await ingresar(page, sim, slug);
      await irA(page, 'Apariencia');
      const previa = page.locator('[data-prueba="vista-previa"]');

      // Una imagen oscura y grande (3200 x 2000), generada acá: no es una foto real.
      await page.locator('[data-prueba="imagen-fondo"]').setInputFiles({
        name: 'fondo-oscuro.png', mimeType: 'image/png', buffer: imagenPng(3200, 2000, [18, 24, 44]),
      });
      await expect(page.locator('.cartel')).toHaveText('Imagen lista. Mirá la vista previa y tocá “Guardar”.');

      // Se subió a la carpeta del negocio, ya achicada a 1600 px y en WebP.
      const rutas = [...sim.archivos.keys()];
      expect(rutas).toHaveLength(1);
      expect(rutas[0]).toMatch(new RegExp(`^${negocio.id}/fondo/[0-9a-f-]{36}\\.webp$`));
      expect(await medidasDe(page, sim, rutas[0])).toEqual({ ancho: 1600, alto: 1000, tipo: 'image/webp' });
      expect(sim.archivos.get(rutas[0])!.cuerpo.length).toBeLessThan(5 * 1024 * 1024);

      // Vista previa en vivo: imagen oscura -> textos claros.
      await expect(previa).toHaveAttribute('data-fondo', 'oscuro');
      await expect(previa.locator('.muestra__capa').first()).toHaveCSS('background-image', /url\(/);

      // Los tres ajustes y el control para suavizar.
      const ajustes = page.getByRole('group', { name: 'Ajuste de la imagen' }).getByRole('button');
      await expect(ajustes).toHaveText(['Rellenar', 'Mosaico', 'Centrar']);
      await ajustes.nth(2).click();
      await expect(previa.locator('.muestra__capa').first()).toHaveCSS('background-repeat', 'no-repeat');
      await ajustes.nth(1).click();
      await expect(previa.locator('.muestra__capa').first()).toHaveCSS('background-repeat', 'repeat');
      await page.locator('#suavizado').fill('70');
      await expect(previa.locator('.muestra__capa').nth(1)).toHaveCSS('opacity', /^0\.64/);
      await sinDesborde(page);

      await page.getByRole('button', { name: 'Guardar apariencia' }).click();
      await expect(page.locator('.cartel')).toHaveText('Apariencia guardada. Ya se ve en tu página.');
      expect(negocio).toMatchObject({
        fondo_tipo: 'imagen', fondo_ajuste: 'mosaico', fondo_suavizado: 70,
        fondo_imagen_url: `${SUPABASE}/storage/v1/object/public/${BUCKET}/${rutas[0]}`,
      });
      expect(negocio.fondo_imagen_tono).toMatch(/^#[0-9a-f]{6}$/);

      // En la página pública: la imagen de fondo en mosaico y los textos claros.
      await page.goto(`${base}/`);
      const sitio = await coloresDelSitio(page);
      expect(sitio.modo).toBe('oscuro');
      expect(sitio.texto).toBeGreaterThan(0.7);
      await expect(page.locator('.sitio__imagen')).toHaveCSS('background-image', new RegExp(rutas[0]));
      await expect(page.locator('.sitio__imagen')).toHaveCSS('background-repeat', 'repeat');
      await expect(page.locator('.sitio__velo')).toHaveCSS('opacity', /^0\.64/);

      // Con una imagen clara pasa lo contrario: textos oscuros.
      await page.goto(`${base}/admin/apariencia`);
      await page.locator('[data-prueba="imagen-fondo"]').setInputFiles({
        name: 'fondo-claro.png', mimeType: 'image/png', buffer: imagenPng(800, 600, [244, 236, 220]),
      });
      await expect(previa).toHaveAttribute('data-fondo', 'claro');
      // La imagen anterior no se pisa ni se borra del Storage.
      expect(sim.archivos.size).toBe(2);
      expect(sim.borrados).toHaveLength(0);

      // "Usar solo el color" vuelve al fondo liso sin perder la imagen.
      await page.getByRole('button', { name: 'Usar solo el color' }).click();
      await expect(previa.locator('.muestra__capa')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Volver a usar la imagen' })).toBeVisible();
    });
  });
}

test('un archivo que no es una imagen se rechaza con un mensaje claro', async ({ page }) => {
  const sim = await preparar(page);
  await ingresar(page, sim, 'heladeria-de-prueba');
  await irA(page, 'Apariencia');
  await page.locator('[data-prueba="imagen-fondo"]').setInputFiles({ name: 'documento.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
  await expect(page.locator('.cartel--error')).toHaveText('Ese archivo no es una imagen. Elegí una foto.');
  expect(sim.archivos.size).toBe(0);
});
