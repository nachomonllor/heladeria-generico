// GUSTOS Y TAMAÑOS: se eligen por separado y en cualquier orden, y el dueño avisa
// con un toque qué se terminó o hasta qué tamaño alcanza.
import { Page, expect, test } from '@playwright/test';
import { alcanzaPara, avisoDeStock, porPeso } from '../src/app/nucleo/gustos';
import { CASOS, aperturas, imagenPng, ingresar, irA, preparar, sinDesborde } from './ayudas';
import { Simulador } from './simulador';

const boton = (page: Page, sim: Simulador, clase: string, nombre: string, slug = 'heladeria') =>
  page.locator(`[data-prueba="armador"] [data-item="${sim.itemsDe(slug, clase).find((i) => i.nombre === nombre)!.id}"]`);
const armado = (page: Page) => page.locator('[data-prueba="armado"]');
const agregar = (page: Page) => armado(page).getByRole('button', { name: 'Agregar' });

async function datos(page: Page): Promise<void> {
  await page.locator('#nombre').fill('Persona de Prueba');
  await page.locator('#telefono').fill('11 2345-6789');
}

test('las reglas: qué alcanza y qué se avisa', () => {
  const t = (gramos: number, unidad: string) => ({ gramos, unidad, max_gustos: 3 }) as any;
  const tamanos = [t(1000, '1 kg'), t(250, '¼ kg'), t(500, ''), t(250, 'otro')];
  expect(porPeso(tamanos).map((x: any) => x.gramos)).toEqual([250, 500, 1000]);
  const con = (alcanza_gramos: number | null) => avisoDeStock({ alcanza_gramos }, tamanos);
  expect(con(null)).toBe('');
  expect(con(1000)).toBe('');
  expect(con(700)).toBe('Queda poco: hasta 500 g');
  expect(con(499)).toBe('Queda poco: hasta ¼ kg');
  expect(con(100)).toBe('Se terminó'); // no alcanza ni para el más chico
  expect(con(0)).toBe('Se terminó');
  expect(alcanzaPara({ alcanza_gramos: 500 }, t(500, ''))).toBe(true);
  expect(alcanzaPara({ alcanza_gramos: 500 }, t(501, ''))).toBe(false);
});

for (const { modulo, slug, base } of CASOS) {
  test(`${modulo} · primero los gustos y después el tamaño, hasta el pedido por WhatsApp`, async ({ page }) => {
    const sim = await preparar(page);
    await page.goto(`${base}/catalogo`);
    await boton(page, sim, 'gusto', 'Limón', slug).click();
    await boton(page, sim, 'gusto', 'Chocolate', slug).click();
    await expect(armado(page)).toContainText('Falta elegir el tamaño.');
    await expect(agregar(page)).toBeDisabled();
    await boton(page, sim, 'tamano', 'Medio kilo', slug).click();
    await agregar(page).click();
    await expect(page.getByRole('status')).toContainText('Agregado: medio kilo de Limón, Chocolate.');

    // El mismo pote elegido en otro orden se suma, no se repite.
    await boton(page, sim, 'tamano', 'Medio kilo', slug).click();
    await boton(page, sim, 'gusto', 'Chocolate', slug).click();
    await boton(page, sim, 'gusto', 'Limón', slug).click();
    await agregar(page).click();
    // Y un postre suelto.
    await page.locator('.item').getByRole('button', { name: 'Agregar', exact: true }).first().click();
    await expect(page.locator('a.barra-pedido')).toContainText('3 productos');
    await page.locator('a.barra-pedido').click();
    await expect(page.locator('[data-prueba="pote"]')).toHaveCount(1);
    await expect(page.locator('.pedir__total')).toContainText('64.000'); // 2 x 16.000 + 32.000
    await datos(page);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('[data-prueba="confirmacion"]')).toBeVisible();
    expect(sim.pedidos[0].items[0]).toEqual({
      item_id: sim.itemsDe(slug, 'tamano')[1].id, nombre: 'Medio kilo', cantidad: 2, precio: 16000, unidad: '½ kg', gustos: ['Limón', 'Chocolate'],
    });
    expect(sim.pedidos[0].total_estimado).toBe(64000);
    expect(decodeURIComponent((await aperturas(page))[0])).toContain('• 2 x Medio kilo: Limón, Chocolate');

    // El dueño lo ve con los gustos, y el resumen cuenta los más pedidos.
    await ingresar(page, sim, slug);
    await expect(page.locator('.pedido__items')).toContainText('2 x Medio kilo: Limón, Chocolate');
    await irA(page, 'Resumen');
    const masPedidos = page.locator('section.seccion').filter({ has: page.getByRole('heading', { name: 'Gustos más pedidos' }) });
    await expect(masPedidos.locator('.renglon')).toHaveCount(2);
  });
}

test('primero el tamaño: no deja pasarse de gustos, y se puede cambiar de idea', async ({ page }) => {
  const sim = await preparar(page);
  await page.goto('/catalogo');
  const cuarto = boton(page, sim, 'tamano', 'Un cuarto');
  await cuarto.click();
  for (const g of ['Dulce de leche', 'Chocolate', 'Vainilla']) await boton(page, sim, 'gusto', g).click();
  await expect(page.locator('[data-prueba="cuenta"]')).toContainText('Ya elegiste los 3');
  await expect(boton(page, sim, 'gusto', 'Limón')).toBeDisabled();
  await boton(page, sim, 'gusto', 'Vainilla').click();
  await expect(boton(page, sim, 'gusto', 'Limón')).toBeEnabled();
  // Se saca el tamaño, se eligen cuatro gustos: en el cuarto ya no entran.
  await cuarto.click();
  await boton(page, sim, 'gusto', 'Limón').click();
  await boton(page, sim, 'gusto', 'Frutilla').click();
  await expect(cuarto).toBeDisabled();
  await expect(cuarto).toContainText('Elegiste más gustos');
  await expect(boton(page, sim, 'tamano', 'Un kilo')).toBeEnabled();
  await sinDesborde(page);
});

test('lo que se terminó no se puede pedir, y lo que queda poco solo en los tamaños que alcanza', async ({ page }) => {
  const sim = await preparar(page);
  sim.gusto('Limón').alcanza_gramos = 0;
  sim.gusto('Chocolate').alcanza_gramos = 500;
  await page.goto('/catalogo');
  const chocolate = boton(page, sim, 'gusto', 'Chocolate');
  const kilo = boton(page, sim, 'tamano', 'Un kilo');
  await expect(boton(page, sim, 'gusto', 'Limón')).toBeDisabled();
  await expect(boton(page, sim, 'gusto', 'Limón')).toContainText('Se terminó');
  await expect(chocolate).toContainText('Queda poco: hasta ½ kg');
  await kilo.click();
  await expect(chocolate).toBeDisabled();
  await kilo.click();
  await chocolate.click();
  await expect(kilo).toBeDisabled();
  await expect(kilo).toContainText('Chocolate no alcanza');
  await boton(page, sim, 'tamano', 'Medio kilo').click();
  await expect(agregar(page)).toBeEnabled();
  await sinDesborde(page);
  // El botón de WhatsApp no tapa "Agregar".
  const a = (await agregar(page).boundingBox())!;
  const w = (await page.locator('.flotante-whatsapp').boundingBox())!;
  expect(a.y + a.height <= w.y || a.x + a.width <= w.x).toBe(true);
  await page.screenshot({ path: 'pruebas/capturas/armador.png' });
});

test('si un gusto se termina mientras completa sus datos, avisa y no manda el pedido', async ({ page }) => {
  const sim = await preparar(page);
  await page.goto('/catalogo');
  await boton(page, sim, 'tamano', 'Un kilo').click();
  await boton(page, sim, 'gusto', 'Vainilla').click();
  await agregar(page).click();
  await page.locator('a.barra-pedido').click();
  await datos(page);
  sim.gusto('Vainilla').alcanza_gramos = 500;
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('[data-prueba="faltantes"]')).toContainText('Vainilla no alcanza para un kilo');
  expect(sim.pedidos).toHaveLength(0);
  expect(await aperturas(page)).toHaveLength(0);
  // Lo saca, y con otra cosa sale.
  await page.getByRole('button', { name: 'Quitar pote' }).click();
  await page.locator('.pedir__sumar').click();
  await page.getByRole('button', { name: 'Agregar', exact: true }).first().click();
  await page.locator('a.barra-pedido').click();
  await page.locator('button[type="submit"]').click(); // sus datos siguen puestos
  await expect(page.locator('[data-prueba="confirmacion"]')).toBeVisible();
});

test('el dueño avisa con un toque y se ve en la página', async ({ page }) => {
  const sim = await preparar(page);
  await ingresar(page, sim, 'heladeria');
  await irA(page, 'Gustos');
  await expect(page.locator('li.fila')).toHaveCount(6);
  const fila = page.locator(`li.fila[data-item="${sim.gusto('Limón').id}"]`);
  const nivel = (nombre: string) => fila.getByRole('button', { name: nombre, exact: true });
  await expect(fila.locator('.stock__boton')).toHaveText(['Hay', 'Se terminó', 'Hasta ½ kg', 'Hasta ¼ kg']);
  await expect(nivel('Hay')).toHaveAttribute('aria-pressed', 'true');
  await nivel('Hasta ½ kg').click();
  await expect(nivel('Hasta ½ kg')).toHaveAttribute('aria-pressed', 'true');
  expect(sim.gusto('Limón').alcanza_gramos).toBe(500);
  await sinDesborde(page);
  await page.screenshot({ path: 'pruebas/capturas/panel-gustos.png', fullPage: true });
  await nivel('Se terminó').click();
  await expect(page.getByRole('button', { name: 'Se terminaron (1)' })).toBeVisible();
  await page.getByRole('button', { name: 'Se terminaron (1)' }).click();
  await expect(page.locator('li.fila')).toHaveCount(1);
  expect(sim.gusto('Limón').alcanza_gramos).toBe(0);
  await page.goto('/catalogo');
  await expect(boton(page, sim, 'gusto', 'Limón')).toBeDisabled();
});

test('el dueño agrega un gusto y cambia un tamaño: valen para todos', async ({ page }) => {
  const sim = await preparar(page);
  await ingresar(page, sim, 'heladeria');
  await irA(page, 'Gustos');
  await page.getByRole('link', { name: '+ Agregar gusto' }).click();
  await expect(page.locator('#precio')).toHaveCount(0);
  await page.locator('#nombre').fill('Pistacho');
  await page.locator('#categoria').fill('Cremas');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('li.fila')).toHaveCount(7);
  expect(sim.gusto('Pistacho')).toMatchObject({ clase: 'gusto', precio: null, alcanza_gramos: null });

  await irA(page, 'Tamaños');
  await expect(page.locator('li.fila')).toHaveCount(3);
  await page.locator('li.fila').first().getByRole('link', { name: 'Editar' }).click();
  await page.locator('#max-gustos').fill('');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.locator('.cartel--error')).toContainText('cuántos gustos entran');
  await page.locator('#max-gustos').fill('1');
  await page.locator('#precio').fill('9900');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect.poll(() => sim.itemsDe('heladeria', 'tamano')[0]).toMatchObject({ max_gustos: 1, precio: 9900, gramos: 250 });

  // Volver a la versión anterior también recupera cuántos gustos entraban.
  await page.locator('[data-prueba="versiones"]').getByRole('button', { name: 'Usar esta versión' }).first().click();
  await expect(page.locator('#max-gustos')).toHaveValue('3');
});

test('con muchos gustos se pueden buscar, y la foto se pone desde "Más opciones"', async ({ page }) => {
  const sim = await preparar(page);
  const base = sim.gusto('Limón');
  for (let i = 0; i < 10; i++) sim.items.push({ ...base, id: `gusto-${i}`, nombre: `Gusto ${i}`, orden: 500 + i });
  await ingresar(page, sim, 'heladeria');
  await irA(page, 'Gustos');
  await page.getByLabel('Buscar un gusto').fill('limon');
  await expect(page.locator('li.fila')).toHaveCount(1);
  await expect(page.locator('.fila__flechas')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Editar' })).toBeHidden();
  await page.getByText('Más opciones').click();
  await page.locator('[data-prueba="foto-lista"]').setInputFiles({ name: 'limon.png', mimeType: 'image/png', buffer: imagenPng(800, 600, [240, 230, 90]) });
  await expect(page.locator('.cartel')).toContainText('Foto de Limón guardada');
  await page.goto('/catalogo');
  await expect(boton(page, sim, 'gusto', 'Limón').locator('img')).toBeVisible();
});

test('desde el inicio, "Armar" llega con el tamaño puesto', async ({ page }) => {
  const sim = await preparar(page);
  await page.goto('/');
  await expect(page.locator('.item', { hasText: 'Tramontana' })).toHaveCount(0);
  await page.locator('.item', { hasText: 'Un kilo' }).getByRole('link', { name: /^Armar un kilo/ }).click();
  await expect(boton(page, sim, 'tamano', 'Un kilo')).toHaveAttribute('aria-pressed', 'true');
});

for (const ancho of [320, 390, 768, 1366]) {
  test(`con fotos, letra grande y contraste nada se sale (${ancho} px)`, async ({ page }) => {
    const sim = await preparar(page);
    await page.setViewportSize({ width: ancho, height: 850 });
    await page.addInitScript(() => localStorage.setItem('lectura', '{"letraGrande":true,"masContraste":true}'));
    const foto = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="200"%3E%3Crect width="300" height="200" fill="%23c96"/%3E%3C/svg%3E';
    for (const i of sim.items) i.foto_url = foto;
    sim.gusto('Vainilla').alcanza_gramos = 250;
    await page.goto('/catalogo');
    await boton(page, sim, 'tamano', 'Un cuarto').click();
    await boton(page, sim, 'gusto', 'Chocolate').click();
    await agregar(page).click();
    await boton(page, sim, 'gusto', 'Vainilla').click();
    await sinDesborde(page);
    // Lo que se está armando no queda abajo de la barra del pedido.
    const a = (await armado(page).boundingBox())!;
    const b = (await page.locator('a.barra-pedido').boundingBox())!;
    expect(a.y + a.height <= b.y || a.y >= b.y + b.height).toBe(true);
    await page.screenshot({ path: `pruebas/capturas/armador-${ancho}.png` });
  });
}
