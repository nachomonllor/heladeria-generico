// PARTE PÚBLICA: la portada y el sitio de un negocio de cada módulo.
import { expect, test } from '@playwright/test';
import { CASOS, preparar, sinDesborde } from './ayudas';

test('la dirección con el nombre de la principal lleva a la raíz', async ({ page }) => {
  const sim = await preparar(page);
  await page.goto('/heladeria/catalogo');
  await expect(page).toHaveURL(/4321\/catalogo$/);
  await expect(page.locator('.item')).toHaveCount(sim.itemsDe('heladeria').length);
});

test('un negocio que no existe, o que no es una heladería, muestra un aviso claro', async ({ page }) => {
  await preparar(page);
  for (const slug of ['este-negocio-no-existe', 'demo-panaderia']) {
    await page.goto(`/${slug}`);
    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Ir al inicio' }).click();
  await expect(page.locator('.encabezado__nombre')).toHaveText('Tu Heladería (demo)');
});

test('el cartel de muestra: se puede cambiar, no se indexa en Google y desaparece cuando es un cliente', async ({ page }) => {
  const sim = await preparar(page);
  const n = sim.negocio('heladeria-de-prueba');
  n.es_ejemplo = false;
  n.textos['aviso'] = 'Página de muestra: no es el sitio oficial';
  await page.goto('/heladeria-de-prueba');
  await expect(page.locator('.sitio__demo')).toHaveText('Página de muestra: no es el sitio oficial');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  delete n.textos['aviso'];
  await page.reload();
  await expect(page.locator('.encabezado__nombre')).toBeVisible();
  await expect(page.locator('.sitio__demo')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test('si el dueño subió la foto de un postre, se ve en el menú', async ({ page }) => {
  const sim = await preparar(page);
  sim.itemsDe('heladeria')[0].foto_url = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"/%3E';
  await page.goto('/catalogo');
  await expect(page.locator('.item').first().locator('img.item__foto')).toBeVisible();
  await expect(page.locator('img.item__foto')).toHaveCount(1);
});

test('si el dueño oculta los precios, no se ven en el sitio', async ({ page }) => {
  const sim = await preparar(page);
  sim.negocio('heladeria-de-prueba').mostrar_precios = false;
  await page.goto('/heladeria-de-prueba/catalogo');
  await expect(page.locator('.item')).toHaveCount(sim.itemsDe('heladeria-de-prueba').length);
  await expect(page.locator('.item__precio strong')).toHaveCount(0);
});

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('la parte pública carga: inicio, lista, formulario y contacto', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const items = sim.itemsDe(slug);
      const textos = { ...sim.moduloDe(slug).textos, ...sim.rubros.find((r) => r.id === negocio.rubro_id)!.textos };

      // Inicio: nombre, frase principal, presentación, destacados, horarios y dirección.
      await page.goto(`${base}/`);
      await expect(page.locator('.encabezado__nombre')).toHaveText(negocio.nombre);
      await expect(page.locator('h1')).toHaveText(negocio.textos.eslogan);
      await expect(page.getByText(negocio.textos.presentacion)).toBeVisible();
      await expect(page.locator('.item')).toHaveCount(6);
      await expect(page.getByRole('heading', { name: 'Horarios', exact: true })).toBeVisible();
      await expect(page.getByText('Calle Falsa 123, Ciudad Ejemplo').first()).toBeVisible();
      await expect(page.getByText('Sitio de demostración · negocio ficticio')).toBeVisible();
      await expect(page).toHaveTitle(negocio.nombre);
      await sinDesborde(page);

      // Lista completa (catálogo, menú, servicios, trabajos o planes).
      await page.locator('nav.menu').getByRole('link', { name: textos.menu_items, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${base}/catalogo$`));
      await expect(page.locator('h1')).toHaveText(textos.titulo_items);
      await expect(page.locator('.item')).toHaveCount(items.length);
      for (const item of items) await expect(page.locator('.item__nombre', { hasText: item.nombre }).first()).toBeVisible();
      // Sin fotos reales: mientras el dueño no suba fotos, todo son dibujos hechos con CSS/SVG.
      await expect(page.locator('.sitio img')).toHaveCount(0);
      await sinDesborde(page);

      // Formulario del módulo.
      await page.locator('nav.menu').getByRole('link', { name: textos.menu_formulario, exact: true }).click();
      await expect(page.locator('h1')).toHaveText(textos.titulo_formulario);
      await expect(page.getByRole('button', { name: textos.boton_formulario })).toBeVisible();
      await sinDesborde(page);

      // Contacto: horarios, Google Maps, WhatsApp, redes y preguntas frecuentes.
      await page.locator('nav.menu').getByRole('link', { name: 'Contacto', exact: true }).click();
      await expect(page.locator('[data-prueba="mapa"]')).toHaveAttribute(
        'href', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Calle Falsa 123, Ciudad Ejemplo')}`,
      );
      await expect(page.locator('.contacto a.boton--whatsapp')).toHaveAttribute('href', /^https:\/\/wa\.me\/5491100000000/);
      await expect(page.locator('.contacto').getByRole('link', { name: 'Instagram' })).toHaveAttribute(
        'href', 'https://www.instagram.com/negocio.de.ejemplo',
      );
      await expect(page.locator('details.pregunta')).toHaveCount(negocio.preguntas.length);
      await sinDesborde(page);

      // El botón flotante de WhatsApp está en todas las páginas menos en el formulario.
      await expect(page.locator('a.flotante-whatsapp')).toHaveAttribute('href', /^https:\/\/wa\.me\/5491100000000\?text=/);
    });

    test('en pantalla de computadora también se ve bien (sin desbordes)', async ({ page }) => {
      await preparar(page);
      await page.setViewportSize({ width: 1280, height: 800 });
      for (const ruta of ['', '/catalogo', '/pedir', '/contacto']) {
        await page.goto(`${base}${ruta || '/'}`);
        await expect(page.locator('.sitio')).toBeVisible();
        await sinDesborde(page);
      }
    });
  });
}
