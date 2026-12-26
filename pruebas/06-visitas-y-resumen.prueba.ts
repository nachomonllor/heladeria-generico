// REGISTRO DE VISITAS (sin datos personales) y sección "Resumen" del panel.
import { expect, test } from '@playwright/test';
import { CASOS, ingresar, irA, preparar, sinDesborde } from './ayudas';

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('visitas: una por página por sesión, sin datos personales, y no cuenta /admin', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const visitas = () => sim.visitas.map((v) => v.ruta);

      await page.goto(`${base}/`);
      await expect.poll(visitas).toEqual(['/']);
      // Solo se manda: negocio, página, origen, si es celular y la zona aproximada. Nada que identifique.
      const enviado = sim.llamadasA('POST', '/rest/v1/visitas')[0].cuerpo;
      expect(Object.keys(enviado).sort()).toEqual(['celular', 'ciudad', 'lat', 'lon', 'negocio_id', 'origen', 'region', 'ruta']);
      expect(enviado).toEqual({
        negocio_id: negocio.id, ruta: '/', origen: 'Directo', celular: true, ciudad: 'Wilde', region: 'Buenos Aires', lat: -34.7, lon: -58.32,
      });
      expect(JSON.stringify(enviado)).not.toMatch(/Mozilla|Chrome|agent|\d+\.\d+\.\d+\.\d+/i);

      // Otra página: una visita más. Volver al inicio o recargar NO suma.
      await page.locator('nav.menu').getByRole('link', { name: 'Contacto' }).click();
      await expect.poll(visitas).toEqual(['/', '/contacto']);
      await page.locator('nav.menu').getByRole('link', { name: 'Inicio' }).click();
      await page.reload();
      await expect(page.locator('.sitio')).toBeVisible();
      await page.goto(`${base}/contacto`);
      await expect(page.locator('.contacto')).toBeVisible();
      await page.goto(`${base}/catalogo`);
      await expect.poll(visitas).toEqual(['/', '/contacto', '/catalogo']);

      // El panel (/admin) no se cuenta.
      await page.goto(`${base}/admin/ingresar`);
      await expect(page.locator('#email')).toBeVisible();
      await page.goto(`${base}/admin`);
      await expect(page.locator('#email')).toBeVisible();
      await page.waitForTimeout(300);
      expect(visitas()).toEqual(['/', '/contacto', '/catalogo']);
      expect(sim.visitas.every((v) => v.negocio_id === negocio.id)).toBe(true);
    });

    test('visitas: las del dueño logueado no se cuentan', async ({ page }) => {
      const sim = await preparar(page);
      await ingresar(page, sim, slug);
      for (const ruta of ['', '/catalogo', '/pedir', '/contacto']) {
        await page.goto(`${base}${ruta || '/'}`);
        await expect(page.locator('.sitio')).toBeVisible();
      }
      await page.waitForTimeout(400);
      expect(sim.visitas).toHaveLength(0);
      expect(sim.llamadasA('POST', '/rest/v1/visitas')).toHaveLength(0);
    });

    test('visitas: un logueado que NO administra este negocio SÍ se cuenta', async ({ page }) => {
      const sim = await preparar(page);
      // El proyecto de Supabase comparte usuarios con otras apps: tener sesión
      // abierta no convierte a nadie en dueño de este negocio.
      const otro = sim.crearUsuario('usuario-de-otra-app@ejemplo.test');
      const duenoAjeno = sim.crearUsuario('dueno-de-otro@ejemplo.test', 'demo-panaderia');
      for (const usuario of [otro, duenoAjeno]) {
        await page.goto(`${base}/admin/ingresar`);
        await page.locator('#email').fill(usuario.email);
        await page.locator('#clave').fill(usuario.clave);
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page.getByRole('alert')).toBeVisible();
        await page.goto(`${base}/`);
        await expect(page.locator('.sitio')).toBeVisible();
        await expect.poll(() => sim.visitas.length).toBe(1); // una por página por sesión
      }
      await page.waitForTimeout(400);
      expect(sim.visitas).toHaveLength(1);
    });

    test('resumen: 7/15/30 días, visitas, orígenes, páginas, pedidos, lo más pedido, tasa y "Copiar resumen"', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const textos = { ...sim.moduloDe(slug).textos, ...sim.rubros.find((r) => r.id === negocio.rubro_id)!.textos };
      const [uno, dos] = sim.itemsDe(slug);
      const hace = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();
      // 10 visitas en la última semana y 4 más hace 20 días.
      const origenes = ['Google', 'Google', 'Google', 'Google', 'Instagram', 'Instagram', 'Instagram', 'WhatsApp', 'WhatsApp', 'Directo'];
      origenes.forEach((origen, i) => sim.visitas.push({ id: 100 + i, negocio_id: negocio.id, creado_en: hace(i % 3), ruta: i < 6 ? '/' : '/catalogo', origen, celular: i < 7 }));
      for (let i = 0; i < 4; i++) sim.visitas.push({ id: 200 + i, negocio_id: negocio.id, creado_en: hace(20), ruta: '/', origen: 'Facebook', celular: false });
      // Visitas de OTRO negocio: no tienen que sumarse.
      sim.visitas.push({ id: 300, negocio_id: sim.negocio('demo-panaderia').id, creado_en: hace(0), ruta: '/', origen: 'Bing', celular: true });
      const renglon = (i: any, cantidad: number) => ({ item_id: i.id, nombre: i.nombre, cantidad, precio: i.precio, unidad: i.unidad });
      sim.agregarPedido(slug, { items: [renglon(uno, 3)], creado_en: hace(1) });
      sim.agregarPedido(slug, { items: [renglon(uno, 1), renglon(dos, 2)], creado_en: hace(0), estado: 'confirmado' });
      sim.agregarPedido(slug, { items: [renglon(dos, 5)], creado_en: hace(25) });

      await ingresar(page, sim, slug);
      await irA(page, 'Resumen');
      await expect(page.locator('[data-prueba="visitas-total"]')).toHaveText('10');
      await expect(page.locator('[data-prueba="numeros"]')).toContainText('(7 desde el celular)');
      await expect(page.locator('[data-prueba="pedidos-total"]')).toHaveText('2');
      await expect(page.locator('[data-prueba="numeros"]')).toContainText('20 de cada 100'); // 2 pedidos / 10 visitas
      await expect(page.locator('.barras').first().locator('.barra')).toHaveCount(7);
      await expect(page.locator('.barras--pedidos .barra')).toHaveCount(7);
      const seccion = (titulo: string) => page.locator('section.seccion', { has: page.getByRole('heading', { name: titulo, exact: true }) });
      await expect(seccion('De dónde llegan').locator('.renglon').first()).toContainText('Google');
      await expect(seccion('De dónde llegan').locator('.renglon').first().locator('strong')).toHaveText('4');
      await expect(seccion('De dónde llegan').locator('.renglon')).toHaveCount(4);
      await expect(seccion('Páginas más vistas').locator('.renglon').first()).toContainText('Inicio');
      await expect(seccion('Páginas más vistas').locator('.renglon').nth(1)).toContainText(textos.menu_items);
      await expect(seccion('Lo más pedido').locator('.renglon').first()).toContainText(uno.nombre);
      await expect(seccion('Lo más pedido').locator('.renglon').first().locator('strong')).toHaveText('4');
      await sinDesborde(page);
      // Las cuentas las hace la función de Supabase (rpc resumen), no el navegador.
      expect(sim.llamadasA('POST', '/rest/v1/rpc/resumen').at(-1)!.cuerpo).toEqual({ p_negocio: negocio.id, p_dias: 7 });
      expect(sim.llamadasA('GET', '/rest/v1/visitas')).toHaveLength(0);

      // 30 días: entran las visitas y el pedido viejos.
      await page.getByRole('button', { name: 'Últimos 30 días' }).click();
      await expect(page.locator('[data-prueba="visitas-total"]')).toHaveText('14');
      await expect(page.locator('[data-prueba="pedidos-total"]')).toHaveText('3');
      await expect(page.locator('.barras').first().locator('.barra')).toHaveCount(30);
      expect(sim.llamadasA('POST', '/rest/v1/rpc/resumen').at(-1)!.cuerpo.p_dias).toBe(30);
      await sinDesborde(page);
      await page.getByRole('button', { name: 'Últimos 15 días' }).click();
      await expect(page.locator('.barras').first().locator('.barra')).toHaveCount(15);
      await expect(page.locator('[data-prueba="visitas-total"]')).toHaveText('10');

      // "Copiar resumen": texto listo para pegar en WhatsApp.
      await page.getByRole('button', { name: 'Copiar resumen' }).click();
      await expect(page.locator('.cartel')).toHaveText('Resumen copiado. Pegalo en WhatsApp.');
      const copiado = await page.evaluate(() => navigator.clipboard.readText());
      expect(copiado).toContain(`*Resumen de ${negocio.nombre}*`);
      expect(copiado).toContain('Últimos 15 días');
      expect(copiado).toContain('Visitas: 10 (7 desde el celular)');
      expect(copiado).toContain('De dónde llegan: Google (4), Instagram (3), WhatsApp (2), Directo (1)');
      expect(copiado).toContain(`Lo más pedido: ${uno.nombre} (4), ${dos.nombre} (2)`);
      expect(copiado).toContain('De cada 100 visitas, 20 terminaron en');
    });
  });
}

test.describe('de dónde llega la visita', () => {
  const casos: [string, { referer?: string; consulta?: string }, string][] = [
    ['Google', { referer: 'https://www.google.com/' }, 'Google'],
    ['Instagram', { referer: 'https://l.instagram.com/' }, 'Instagram'],
    ['Facebook', { referer: 'https://m.facebook.com/' }, 'Facebook'],
    ['Bing', { referer: 'https://www.bing.com/' }, 'Bing'],
    ['WhatsApp (link con utm_source)', { consulta: '?utm_source=whatsapp' }, 'WhatsApp'],
    ['otro sitio', { referer: 'https://un-blog-cualquiera.example/' }, 'Otro sitio'],
    ['directo', {}, 'Directo'],
  ];
  for (const [nombre, { referer, consulta }, esperado] of casos) {
    test(nombre, async ({ page }) => {
      const sim = await preparar(page);
      await page.goto(`/heladeria-de-prueba${consulta ?? ''}`, { referer });
      await expect.poll(() => sim.visitas.map((v) => v.origen)).toEqual([esperado]);
    });
  }

  test('en una computadora la visita no se marca como celular', async ({ browser }) => {
    const contexto = await browser.newContext({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });
    const page = await contexto.newPage();
    const sim = await preparar(page);
    await page.goto('/heladeria-de-prueba');
    await expect.poll(() => sim.visitas.map((v) => v.celular)).toEqual([false]);
    await contexto.close();
  });
});
