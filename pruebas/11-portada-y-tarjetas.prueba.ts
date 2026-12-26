// FOTO GRANDE DEL INICIO y tarjetas del menú cuando los platos tienen foto.
import { expect, test } from '@playwright/test';
import { CASOS, imagenPng, ingresar, irA, medidasDe, preparar, sinDesborde } from './ayudas';

for (const { modulo, slug, base } of CASOS) {
  test(`${modulo} · la foto grande del inicio se elige, se ve y se puede quitar`, async ({ page }) => {
    const sim = await preparar(page);
    const negocio = sim.negocio(slug);
    await page.goto(`${base}/`);
    await expect(page.locator('.portada app-figura')).toBeVisible();

    await ingresar(page, sim, slug);
    await irA(page, 'Mi negocio');
    await page.locator('[data-prueba="portada"]').setInputFiles({ name: 'local.png', mimeType: 'image/png', buffer: imagenPng(3000, 2000, [214, 150, 60]) });
    await expect(page.locator('.cartel')).toContainText('Foto lista');
    const [ruta] = [...sim.archivos.keys()];
    expect(ruta).toMatch(new RegExp(`^${negocio.id}/portada/`));
    expect(await medidasDe(page, sim, ruta)).toEqual({ ancho: 1600, alto: 1067, tipo: 'image/webp' });
    await expect(page.locator('[data-prueba="vista-portada"] img')).toHaveAttribute('src', new RegExp(ruta));
    await sinDesborde(page);
    await page.locator('.cartel').click();
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.locator('.cartel')).toContainText('Cambios guardados');
    expect(negocio.portada_url).toContain(ruta);

    await page.goto(`${base}/`);
    await expect(page.locator('img.portada__foto')).toHaveAttribute('src', new RegExp(ruta));
    await expect(page.locator('.portada app-figura')).toHaveCount(0);
    await sinDesborde(page);

    await page.goto(`${base}/admin/negocio`);
    await page.getByRole('button', { name: 'Quitar foto' }).click();
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.locator('.cartel')).toContainText('Cambios guardados');
    expect(negocio.portada_url).toBeNull();
    expect(sim.archivos.size).toBe(1); // la imagen no se borra
  });
}

for (const ancho of [320, 390, 768, 1024, 1366, 1779]) {
  test(`con fotos, el botón nunca tapa el precio (${ancho} px)`, async ({ page }) => {
    const sim = await preparar(page);
    await page.setViewportSize({ width: ancho, height: 960 });
    const foto = `data:image/png;base64,${imagenPng(300, 200, [214, 150, 60]).toString('base64')}`;
    for (const item of sim.itemsDe('heladeria')) item.foto_url = foto;
    for (const item of sim.itemsDe('heladeria').slice(0, 4)) item.destacado = true;
    for (const pagina of ['/', '/catalogo']) {
      await page.goto(pagina);
      await page.locator('.item').first().getByRole('button', { name: 'Agregar', exact: true }).click(); // uno queda con contador
      const tapados = await page.locator('.item').evaluateAll((lista) =>
        lista.filter((t) => {
          const precio = t.querySelector('.item__precio strong')?.getBoundingClientRect();
          const boton = t.querySelector('.item__pie .boton, .item__pie .contador')!.getBoundingClientRect();
          const tarjeta = t.getBoundingClientRect();
          return (precio && precio.right > boton.left) || boton.right > tarjeta.right;
        }).length,
      );
      expect(tapados).toBe(0);
      await sinDesborde(page);
      if (pagina === '/') await page.screenshot({ path: `pruebas/capturas/fotos-${ancho}.png` });
    }
  });
}
