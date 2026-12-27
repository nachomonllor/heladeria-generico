// FORMULARIO PÚBLICO: pedido, turno, presupuesto, consulta o inscripción.
// Lo importante: PRIMERO se guarda en Supabase y DESPUÉS se abre WhatsApp.
import { Page, expect, test } from '@playwright/test';
import { CASOS, aperturas, manana, preparar } from './ayudas';
import { Simulador } from './simulador';

/** Completa el formulario según lo que pide el módulo. Devuelve los ítems elegidos. */
async function completar(page: Page, sim: Simulador, slug: string): Promise<string[]> {
  const config = sim.moduloDe(slug).config;
  const items = sim.itemsDe(slug);
  const elegidos: string[] = [];

  if (config.elegir_items === 'varios') {
    // Dos unidades del primero y una del segundo.
    // Se eligen en el menú, y la barra trae de vuelta al formulario.
    await page.locator('.pedir__sumar').click();
    const tarjeta = (n: number) => page.locator('.item', { hasText: items[n].nombre }).first();
    await tarjeta(0).getByRole('button', { name: 'Agregar', exact: true }).click();
    await tarjeta(0).getByRole('button', { name: 'Agregar uno' }).click();
    await tarjeta(1).getByRole('button', { name: 'Agregar', exact: true }).click();
    await page.locator('a.barra-pedido').click();
    elegidos.push(items[0].nombre, items[1].nombre);
  } else if (config.elegir_items === 'uno') {
    await page.locator('label.opcion', { hasText: items[1].nombre }).click();
    elegidos.push(items[1].nombre);
  }
  if (config.pide_fecha) await page.locator('#fecha').fill(manana());
  if (config.pide_hora) await page.locator('#hora').fill('17:30');
  if (config.pide_direccion) await page.locator('#direccion').fill('Barrio de Prueba, calle 9');
  await page.locator('#nombre').fill('Persona de Prueba');
  await page.locator('#telefono').fill('11 2345-6789');
  await page.locator('#notas').fill('Esto es una prueba automática.');
  return elegidos;
}

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('el formulario primero guarda en Supabase y después abre WhatsApp', async ({ page }) => {
      const sim = await preparar(page);
      const mod = sim.moduloDe(slug);
      await page.goto(`${base}/pedir`);
      await expect(page.locator('form.pedir__formulario')).toBeVisible();

      const elegidos = await completar(page, sim, slug);
      await page.locator('button[type="submit"]').click();
      await expect(page.locator('[data-prueba="confirmacion"]')).toBeVisible();

      // 1) Quedó guardado, pendiente y con el tipo del módulo.
      expect(sim.pedidos).toHaveLength(1);
      const guardado = sim.pedidos[0];
      expect(guardado.negocio_id).toBe(sim.negocio(slug).id);
      expect(guardado.tipo).toBe(mod.tipo_solicitud);
      expect(guardado.estado).toBe('pendiente');
      expect(guardado.nombre).toBe('Persona de Prueba');
      expect(guardado.telefono).toBe('11 2345-6789');
      expect(guardado.notas).toBe('Esto es una prueba automática.');
      expect(guardado.items.map((i: any) => i.nombre)).toEqual(elegidos);
      if (mod.config.elegir_items === 'varios') expect(guardado.items[0].cantidad).toBe(2);
      expect(guardado.fecha).toBe(mod.config.pide_fecha ? manana() : null);
      expect(guardado.hora).toBe(mod.config.pide_hora ? '17:30' : '');
      expect(guardado.direccion).toBe(mod.config.pide_direccion ? 'Barrio de Prueba, calle 9' : '');

      // 2) El pedido se mandó sin pedir que la base lo devuelva (el público no puede leer pedidos).
      const alta = sim.llamadasA('POST', '/rest/v1/pedidos');
      expect(alta).toHaveLength(1);
      expect(alta[0].usuario).toBeNull();

      // 3) WhatsApp se abrió DESPUÉS de guardar, con el número del negocio y el mensaje armado.
      const abiertos = await aperturas(page);
      expect(abiertos).toHaveLength(1);
      expect(abiertos[0]).toMatch(/^https:\/\/wa\.me\/5491100000000\?text=/);
      const mensaje = decodeURIComponent(abiertos[0].split('?text=')[1]);
      expect(mensaje).toContain(mod.textos.saludo_whatsapp);
      expect(mensaje).toContain('Persona de Prueba');
      for (const nombre of elegidos) expect(mensaje).toContain(nombre);
      const guardar = sim.eventos.indexOf(`guardado:${mod.tipo_solicitud}`);
      const abrir = sim.eventos.indexOf('whatsapp');
      expect(guardar).toBeGreaterThanOrEqual(0);
      expect(abrir).toBeGreaterThan(guardar);

      // 4) Por si el navegador bloqueó la ventana, queda el botón para abrirlo a mano.
      await expect(page.locator('[data-prueba="confirmacion"] a.boton--whatsapp')).toHaveAttribute('href', abiertos[0]);
    });

    test('si no se pudo guardar, avisa y NO abre WhatsApp', async ({ page }) => {
      const sim = await preparar(page);
      sim.fallarPedidos = true;
      await page.goto(`${base}/pedir`);
      await completar(page, sim, slug);
      await page.locator('button[type="submit"]').click();
      await expect(page.locator('p.nota--error')).toBeVisible();
      expect(sim.pedidos).toHaveLength(0);
      expect(await aperturas(page)).toHaveLength(0);
      await expect(page.locator('[data-prueba="confirmacion"]')).toHaveCount(0);
    });

    test('si falta algo, dice qué falta y no manda nada', async ({ page }) => {
      const sim = await preparar(page);
      await page.goto(`${base}/pedir`);
      await expect(page.locator('form.pedir__formulario')).toBeVisible();
      await page.locator('button[type="submit"]').click();
      await expect(page.locator('[data-prueba="faltantes"]')).toContainText('Escribí tu nombre.');
      expect(sim.llamadasA('POST', '/rest/v1/pedidos')).toHaveLength(0);
      expect(await aperturas(page)).toHaveLength(0);
    });
  });
}

test('el día ya viene puesto en hoy', async ({ page }) => {
  await preparar(page);
  await page.goto('/pedir');
  await expect(page.locator('#fecha')).toHaveValue(new Date().toLocaleDateString('sv-SE'));
});

test('en el catálogo, "Agregar" suma al pedido y la barra lleva al formulario', async ({ page }) => {
  const sim = await preparar(page);
  await page.goto('/heladeria-de-prueba/catalogo');
  await page.locator('.item').first().getByRole('button', { name: 'Agregar', exact: true }).click();
  await page.locator('.item').first().getByRole('button', { name: 'Agregar uno' }).click();
  await expect(page.locator('a.barra-pedido')).toContainText('2 productos');
  await page.locator('a.barra-pedido').click();
  await expect(page).toHaveURL(/\/heladeria-de-prueba\/pedir$/);
  const primero = sim.itemsDe('heladeria-de-prueba')[0];
  await expect(page.locator('.pedir__total')).toContainText((primero.precio * 2).toLocaleString('es-AR'));
});

test('el formulario muestra solo lo elegido, y lo escrito no se pierde al volver por algo más', async ({ page }) => {
  const sim = await preparar(page);
  const [uno, dos] = sim.itemsDe('heladeria-de-prueba');
  await page.goto('/heladeria-de-prueba/pedir');
  // Sin nada elegido no hay una lista en cero: invita a ir al menú.
  await expect(page.getByText('Todavía no elegiste nada.')).toBeVisible();
  await expect(page.locator('.renglon')).toHaveCount(0);
  await page.locator('.pedir__sumar').click();
  await page.locator('.item', { hasText: uno.nombre }).first().getByRole('button', { name: 'Agregar', exact: true }).click();
  await page.locator('a.barra-pedido').click();
  await expect(page.locator('.renglon')).toHaveCount(1);
  await expect(page.locator('.renglon')).toContainText(uno.nombre);

  await page.locator('#nombre').fill('Ana');
  await page.locator('#notas').fill('Sin cebolla');
  await page.getByRole('link', { name: 'Agregar algo más' }).click();
  await page.locator('.item', { hasText: dos.nombre }).first().getByRole('button', { name: 'Agregar', exact: true }).click();
  await page.locator('a.barra-pedido').click();
  await expect(page.locator('.renglon')).toHaveCount(2);
  await expect(page.locator('#nombre')).toHaveValue('Ana');
  await expect(page.locator('#notas')).toHaveValue('Sin cebolla');
  await page.locator('.pedir').screenshot({ path: 'pruebas/capturas/pedir-elegidos.png' });

  // Al bajar a cero, el renglón se va.
  await page.locator('.renglon').first().getByRole('button', { name: 'Quitar uno' }).click();
  await expect(page.locator('.renglon')).toHaveCount(1);
  await expect(page.locator('.renglon')).toContainText(dos.nombre);
});
