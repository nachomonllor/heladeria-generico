// FOTO DE CADA COMIDA Y FAVICON: lo que más va a tocar el dueño.
import { expect, test } from '@playwright/test';
import { CASOS, imagenPng, ingresar, irA, medidasDe, preparar, sinDesborde } from './ayudas';

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('agregar la foto desde la lista: queda guardada sola y se ve en el menú y en el inicio', async ({ page }) => {
      const sim = await preparar(page);
      const [postre] = sim.itemsDe(slug);
      await ingresar(page, sim, slug);
      await irA(page, 'Otros productos');
      const fila = page.locator(`li.fila[data-item="${postre.id}"]`);
      await expect(fila.getByText('Agregar foto')).toBeVisible();
      await fila.locator('[data-prueba="foto-lista"]').setInputFiles({ name: 'muzza.png', mimeType: 'image/png', buffer: imagenPng(3000, 2000, [214, 150, 60]) });
      await expect(page.locator('.cartel')).toContainText('Foto de Torta helada guardada');
      await expect(fila.getByText('Cambiar foto')).toBeVisible();
      const [ruta] = [...sim.archivos.keys()];
      expect(ruta).toMatch(new RegExp(`^${sim.negocio(slug).id}/items/`));
      expect(await medidasDe(page, sim, ruta)).toEqual({ ancho: 1600, alto: 1067, tipo: 'image/webp' });
      expect(postre.foto_url).toContain(ruta);
      await sinDesborde(page);
      for (const pagina of ['/catalogo', '/']) {
        await page.goto(`${base}${pagina}`);
        await expect(page.locator(`.item[data-item="${postre.id}"] img.item__foto`)).toHaveAttribute('src', new RegExp(ruta));
        await sinDesborde(page);
      }
    });

    test('favicon: iniciales de entrada, se elige otro, se ve en la pestaña y se puede volver atrás', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const icono = page.locator('#icono-del-sitio');
      await ingresar(page, sim, slug);
      await expect(icono).toHaveAttribute('href', /^data:image\/svg/);
      await irA(page, 'Mi negocio');
      await expect(page.locator('[data-prueba="vista-favicon"] img')).toHaveAttribute('src', /^data:image\/svg/);

      // Una imagen apaisada: se recorta el centro en un cuadrado.
      await page.locator('[data-prueba="favicon"]').setInputFiles({ name: 'icono.png', mimeType: 'image/png', buffer: imagenPng(900, 500, [20, 120, 60]) });
      await expect(page.locator('.cartel')).toContainText('Ícono listo');
      const [ruta] = [...sim.archivos.keys()];
      expect(ruta).toMatch(new RegExp(`^${negocio.id}/favicon/.+\\.png$`));
      expect(await medidasDe(page, sim, ruta)).toEqual({ ancho: 128, alto: 128, tipo: 'image/png' });
      await expect(page.locator('[data-prueba="vista-favicon"] img')).toHaveAttribute('src', new RegExp(ruta));
      await sinDesborde(page);
      expect(negocio.favicon_url).toBeNull(); // todavía no guardó

      await page.locator('.cartel').click();
      await page.getByRole('button', { name: 'Guardar cambios' }).click();
      await expect(page.locator('.cartel')).toContainText('Cambios guardados');
      expect(negocio.favicon_url).toContain(ruta);
      expect(negocio.logo_url).toBeNull(); // el logo no se toca
      await expect(icono).toHaveAttribute('href', new RegExp(ruta));
      await page.goto(`${base}/`);
      await expect(icono).toHaveAttribute('href', new RegExp(ruta));

      // Quitarlo vuelve a las iniciales; la imagen no se borra.
      await page.goto(`${base}/admin/negocio`);
      await page.getByRole('button', { name: 'Quitar', exact: true }).first().click();
      await page.getByRole('button', { name: 'Guardar cambios' }).click();
      await expect(page.locator('.cartel')).toContainText('Cambios guardados');
      await expect(icono).toHaveAttribute('href', /^data:image\/svg/);
      expect(sim.archivos.size).toBe(1);
      expect(sim.borrados).toHaveLength(0);
    });
  });
}
