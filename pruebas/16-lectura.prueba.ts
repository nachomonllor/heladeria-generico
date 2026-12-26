// BOTÓN "Aa": letra más grande y más contraste, elegidos por quien mira la página.
import { Page, expect, test } from '@playwright/test';
import { contraste } from '../src/app/nucleo/color';
import { COLORES_FONDO, COLORES_MARCA, calcularTema, conMasContraste } from '../src/app/nucleo/tema';
import { CASOS, ingresar, preparar, sinDesborde } from './ayudas';

const letra = (page: Page) => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
const abrir = (page: Page) => page.getByRole('button', { name: 'Aa: letra y contraste' }).click();

/** En cada tarjeta, el botón (o el contador) no pisa el precio ni se sale. */
async function tarjetasSanas(page: Page): Promise<void> {
  const mal = await page.locator('.item').evaluateAll((lista) =>
    lista.filter((t) => {
      const caja = t.getBoundingClientRect();
      const boton = t.querySelector('.item__pie .boton, .contador')?.getBoundingClientRect();
      if (!boton) return false;
      const precio = t.querySelector('.item__precio strong')?.getBoundingClientRect();
      const pisa = !!precio && precio.right > boton.left && precio.left < boton.right && precio.bottom > boton.top && precio.top < boton.bottom;
      return pisa || boton.right > caja.right + 1 || boton.left < caja.left;
    }).map((t) => t.textContent),
  );
  expect(mal).toEqual([]);
}

test('con más contraste, todos los colores posibles se leen a 7 a 1', () => {
  for (const f of COLORES_FONDO) {
    for (const m of COLORES_MARCA) {
      const v = conMasContraste(calcularTema({
        color_primario: m.color, fondo_tipo: 'color', fondo_color: f.color, fondo_imagen_url: null,
        fondo_imagen_tono: null, fondo_ajuste: 'rellenar', fondo_suavizado: 50,
      })).variables;
      expect(contraste(v['--texto'], v['--fondo']), `${f.nombre}`).toBeGreaterThan(20);
      expect(contraste(v['--sobre-primario'], v['--primario']), `${m.nombre} sobre ${f.nombre}`).toBeGreaterThanOrEqual(7);
      expect(contraste('#ffffff', v['--whatsapp'])).toBeGreaterThanOrEqual(7);
    }
  }
});

for (const { modulo, slug, base } of CASOS) {
  test(`${modulo} · se elige, se recuerda y no toca el panel`, async ({ page }) => {
    const sim = await preparar(page);
    await page.goto(base || '/');
    const chica = await letra(page);
    await abrir(page);
    const grande = page.getByRole('switch', { name: 'Letra más grande' });
    await grande.check();
    await expect.poll(() => letra(page)).toBeCloseTo(chica * 1.25);
    await page.getByRole('switch', { name: 'Más contraste' }).check();
    await expect(page.locator('.sitio')).toHaveCSS('color', /rgb\((0, 0, 0|255, 255, 255)\)/);

    // Se cierra con Escape, y tocando afuera.
    await page.keyboard.press('Escape');
    await expect(grande).toBeHidden();
    await abrir(page);
    await page.locator('h1').first().click();
    await expect(grande).toBeHidden();

    await page.reload();
    await expect(page.locator('h1').first()).toBeVisible();
    await expect.poll(() => letra(page)).toBeCloseTo(chica * 1.25);

    await ingresar(page, sim, slug);
    await expect.poll(() => letra(page)).toBe(chica);
  });
}

for (const ancho of [320, 390, 768, 1024, 1366]) {
  test(`con letra grande y más contraste nada se pisa ni se sale (${ancho} px)`, async ({ page }) => {
    const sim = await preparar(page);
    await page.setViewportSize({ width: ancho, height: 850 });
    await page.addInitScript(() => localStorage.setItem('lectura', '{"letraGrande":true,"masContraste":true}'));
    for (const item of sim.itemsDe('heladeria').slice(0, 5)) {
      item.destacado = true;
      item.foto_url = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="200"%3E%3Crect width="300" height="200" fill="%23c96"/%3E%3C/svg%3E';
    }
    for (const ruta of ['/', '/catalogo', '/contacto']) {
      await page.goto(ruta);
      await expect(page.locator('h1').first()).toBeVisible();
      await sinDesborde(page);
      await tarjetasSanas(page);
    }
    await page.goto('/catalogo');
    await page.locator('.item').getByRole('button', { name: 'Agregar', exact: true }).first().click();
    await tarjetasSanas(page);
    await abrir(page);
    const caja = (await page.locator('.lectura__opciones').boundingBox())!;
    expect(caja.x).toBeGreaterThanOrEqual(0);
    expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
    await page.screenshot({ path: `pruebas/capturas/lectura-${ancho}.png` });
    await page.getByRole('link', { name: /Continuar/ }).click();
    await expect(page.locator('#nombre')).toBeVisible();
    await sinDesborde(page);
  });
}
