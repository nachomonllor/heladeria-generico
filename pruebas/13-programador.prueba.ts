// PANTALLA DEL PROGRAMADOR y anotaciones técnicas, sin datos de los clientes.
import { expect, test } from '@playwright/test';
import { sinDatosPersonales } from '../src/app/nucleo/utilidades';
import { CASOS, ingresar, preparar, sinDesborde } from './ayudas';

test('los mensajes de error se guardan sin emails, teléfonos ni datos de la dirección', () => {
  expect(sinDatosPersonales('falló para alguien@ejemplo.test, tel +54 9 11 5555-0000')).toBe('falló para [email], tel [número]');
  expect(sinDatosPersonales('GET https://ejemplo.test/a?tel=1155550000#b falló')).toBe('GET https://ejemplo.test/a falló');
  expect(sinDatosPersonales('error 404 en 3 intentos')).toBe('error 404 en 3 intentos');
  expect(sinDatosPersonales('a'.repeat(900))).toHaveLength(300);
});

for (const { modulo, slug, base } of CASOS) {
  test(`${modulo} · se anota lo que pasa sin guardar nada del cliente`, async ({ page }) => {
    const sim = await preparar(page);
    const cuantos = (tipo: string) => sim.registro.filter((r) => r.tipo === tipo).length;
    await page.goto(`${base}/catalogo`);
    const agregar = page.locator('.item').getByRole('button', { name: 'Agregar', exact: true });
    await agregar.first().click();
    await agregar.first().click();
    await expect.poll(() => cuantos('empezo_pedido')).toBe(1);

    // Un error inesperado de la página, repetido: se anota una sola vez.
    await page.evaluate(() => {
      for (let i = 0; i < 3; i++) setTimeout(() => { throw new Error('se rompió con alguien@ejemplo.test'); });
    });
    await expect.poll(() => cuantos('error')).toBe(1);
    expect(sim.registro.at(-1)!['detalle']).toContain('[email]');

    // El pedido no se puede guardar: el cliente ve el error y queda anotado.
    sim.fallarPedidos = true;
    await page.getByRole('link', { name: /Continuar/ }).click();
    await expect(page.getByText('solo para este pedido')).toBeVisible();
    await page.locator('#nombre').fill('Cliente de prueba');
    await page.locator('#telefono').fill('11 5555 0000');
    await page.getByRole('button', { name: 'Enviar pedido' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect.poll(() => cuantos('pedido_fallido')).toBe(1);

    const todo = JSON.stringify(sim.registro);
    for (const privado of ['Cliente de prueba', '5555', 'ejemplo.test']) expect(todo).not.toContain(privado);
  });
}

test('el programador ve el uso, las zonas y las fallas', async ({ page }) => {
  const sim = await preparar(page);
  const yo = sim.crearUsuario('programador@ejemplo.test', 'heladeria');
  sim.programadores.push(yo.id);
  const n = sim.negocio('heladeria');
  sim.agregarPedido('heladeria');
  sim.registro.push({ id: 1, negocio_id: n.id, tipo: 'error', detalle: 'TypeError: x', pantalla: '/catalogo', celular: true, creado_en: new Date().toISOString() });
  await ingresar(page, sim, 'heladeria', yo.email);
  await expect.poll(() => sim.registro.some((r) => r.tipo === 'entro_panel')).toBe(true);
  await page.goto('/programador');
  const fila = page.locator('[data-prueba="negocios"] tbody tr').filter({ hasText: n.nombre }).first();
  await expect(fila.locator('td').nth(3)).toHaveText('1');
  await expect(fila.locator('td').nth(4)).toHaveText('1');
  // Todavía no hubo visitas: la tabla lo dice.
  await expect(page.locator('[data-prueba="actividad"]')).toContainText('No hay nada en este período.');
  await expect(page.locator('[data-prueba="registro"] li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Solo fallas' }).click();
  await expect(page.locator('[data-prueba="registro"] li')).toHaveCount(1);
  await expect(page.locator('body')).not.toContainText('Cliente de prueba');
  await sinDesborde(page);
  await page.getByRole('button', { name: 'Solo fallas' }).click();
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.screenshot({ path: 'pruebas/capturas/programador.png', fullPage: true });
});

test('un dueño no entra, y sin sesión tampoco', async ({ page }) => {
  const sim = await preparar(page);
  await page.goto('/programador');
  await expect(page.getByText('entrá con tu cuenta')).toBeVisible();
  await ingresar(page, sim, 'heladeria');
  await page.goto('/programador');
  await expect(page.getByText('Es solo para el programador')).toBeVisible();
  await expect(page.locator('[data-prueba="negocios"]')).toHaveCount(0);
});

test('cada visita lleva la zona aproximada, sin la IP, con una sola consulta por sesión', async ({ page }) => {
  const sim = await preparar(page);
  await page.goto('/');
  await expect.poll(() => sim.visitas.length).toBe(1);
  await page.goto('/catalogo');
  await expect.poll(() => sim.visitas.length).toBe(2);
  expect(sim.visitas[0]).toMatchObject({ ciudad: 'Wilde', region: 'Buenos Aires', lat: -34.7, lon: -58.32 });
  expect(sim.consultasDeZona).toBe(1);
  expect(JSON.stringify([sim.llamadas, sim.visitas])).not.toContain('203.0.113.9');
  await expect(page.getByText('su zona aproximada, sin identificarte')).toBeVisible();

  const yo = sim.crearUsuario('programador@ejemplo.test', 'heladeria');
  sim.programadores.push(yo.id);
  await ingresar(page, sim, 'heladeria', yo.email);
  await page.goto('/programador');
  // De entrada: ciudad, región y cantidad, como el select agrupado.
  const actividad = page.locator('[data-prueba="actividad"]');
  await expect(actividad.locator('th')).toHaveText(['Ciudad', 'Región', 'Cantidad']);
  await expect(actividad.locator('tbody tr').first()).toContainText('Wilde');
  await expect(actividad.locator('tbody tr').first().locator('td').last()).toHaveText(String(sim.visitas.length));
  await sinDesborde(page);
  await page.screenshot({ path: 'pruebas/capturas/actividad-celular.png', fullPage: true });

  // Todas las columnas, y con el ingreso al panel además de las visitas.
  await actividad.getByRole('button', { name: 'Ver todo' }).click();
  await expect(actividad.locator('th')).toHaveCount(12);
  await expect(actividad.locator('tbody')).toContainText('El dueño entró al panel');
  await expect(actividad.getByRole('link', { name: '-34.7' }).first()).toHaveAttribute('href', /maps\?q=-34\.7,-58\.32/);

  // Se destilda una columna y la elección queda para la próxima.
  await actividad.getByLabel('Pantalla').uncheck();
  await expect(actividad.locator('th')).toHaveCount(11);
  await page.reload();
  await expect(actividad.locator('th')).toHaveCount(11);
  await expect(actividad.getByLabel('Pantalla')).not.toBeChecked();

  // Sin ninguna columna avisa, no se rompe.
  const tildadas = actividad.locator('fieldset').first().getByRole('checkbox', { checked: true });
  while (await tildadas.count()) await tildadas.first().click();
  await expect(actividad.getByText('Tildá al menos una columna.')).toBeVisible();
  await actividad.getByRole('button', { name: 'Ver todo' }).click();
  await sinDesborde(page);
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.screenshot({ path: 'pruebas/capturas/visitas.png', fullPage: true });
});

test('si no se puede saber la zona, la visita se cuenta igual', async ({ page }) => {
  const sim = await preparar(page);
  sim.fallarZona = true;
  await page.goto('/');
  await expect.poll(() => sim.visitas.length).toBe(1);
  expect(sim.visitas[0]['ciudad']).toBeUndefined();
});

test('si se va antes de que llegue la zona, la visita no queda marcada como contada', async ({ page }) => {
  const sim = await preparar(page);
  let soltar = () => {};
  const espera = new Promise<void>((r) => (soltar = r));
  let primera = true;
  await page.route('https://get.geojs.io/**', async (ruta) => {
    if (primera) {
      primera = false;
      await espera;
    }
    await ruta.fallback().catch(() => {});
  });
  await page.goto('/');
  await expect(page.locator('.sitio')).toBeVisible();
  await page.goto('about:blank');
  expect(sim.visitas).toHaveLength(0);
  soltar();
  await page.goto('/');
  await expect.poll(() => sim.visitas.length).toBe(1);
});
