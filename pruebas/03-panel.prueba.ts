// PANEL DEL DUEÑO: ingreso, productos/servicios/trabajos, papelera, versiones y pedidos.
import { expect, test } from '@playwright/test';
import { CASOS, CLAVE, ingresar, irA, manana, preparar, sinDesborde } from './ayudas';

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('login: solo entra el dueño de ESE negocio', async ({ page }) => {
      const sim = await preparar(page);
      const dueno = sim.crearUsuario('dueno@ejemplo.test', slug);
      // Usuarios del mismo proyecto de Supabase que NO administran este negocio.
      const deOtraApp = sim.crearUsuario('usuario-de-otra-app@ejemplo.test');
      const duenoDeOtro = sim.crearUsuario('dueno-de-otro-negocio@ejemplo.test', 'demo-panaderia');

      // Sin sesión, el panel manda a la pantalla de ingreso.
      await page.goto(`${base}/admin/items`);
      await expect(page).toHaveURL(new RegExp(`${base}/admin/ingresar$`));

      // Contraseña equivocada.
      await page.locator('#email').fill(dueno.email);
      await page.locator('#clave').fill('no-es-la-clave');
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(page.getByRole('alert')).toHaveText('El email o la contraseña no son correctos.');

      // Estar logueado no alcanza: tiene que ser el dueño de este negocio.
      for (const ajeno of [deOtraApp, duenoDeOtro]) {
        await page.locator('#email').fill(ajeno.email);
        await page.locator('#clave').fill(CLAVE);
        await page.getByRole('button', { name: 'Entrar' }).click();
        await expect(page.getByRole('alert')).toHaveText('Esa cuenta no administra este negocio. Entrá con la cuenta del dueño.');
        await expect(page).toHaveURL(new RegExp(`${base}/admin/ingresar`));
        // Aunque escriba la dirección del panel a mano, no pasa.
        await page.goto(`${base}/admin`);
        await expect(page).toHaveURL(new RegExp(`${base}/admin/ingresar\\?motivo=sin-permiso$`));
        await expect(page.locator('.barra__titulo')).toHaveCount(0);
      }

      // El dueño sí entra, y al salir vuelve a su página.
      await page.locator('#email').fill(dueno.email);
      await page.locator('#clave').fill(CLAVE);
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(page).toHaveURL(new RegExp(`${base}/admin$`));
      await expect(page.locator('.barra__titulo')).toContainText(sim.negocio(slug).nombre);
      await sinDesborde(page);
      await page.getByRole('button', { name: 'Salir' }).click();
      await expect(page).toHaveURL(new RegExp(`4321${base}/?$`));
      await page.goto(`${base}/admin`);
      await expect(page).toHaveURL(new RegExp(`${base}/admin/ingresar$`));
    });

    test('crear y editar: queda guardado y se ve en la página', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const textos = { ...sim.moduloDe(slug).textos, ...sim.rubros.find((r) => r.id === negocio.rubro_id)!.textos };
      const cuantos = sim.itemsDe(slug).length;
      await ingresar(page, sim, slug);
      await irA(page, 'Otros productos');

      // Crear.
      await page.getByRole('link', { name: `+ Agregar ${textos.item_singular}` }).click();
      await page.locator('#nombre').fill('Nuevo de prueba');
      await page.locator('#descripcion').fill('Cargado por la prueba automática.');
      await page.locator('#precio').fill('12345');
      await page.locator('#categoria').fill('Pruebas');
      await sinDesborde(page);
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(page).toHaveURL(new RegExp(`${base}/admin/items$`));
      await expect(page.locator('li.fila')).toHaveCount(cuantos + 1);
      const creado = sim.items.find((i) => i.nombre === 'Nuevo de prueba')!;
      expect(creado).toMatchObject({ negocio_id: negocio.id, precio: 12345, categoria: 'Pruebas', activo: true, borrado_en: null });
      // Va al final de la lista.
      expect(creado.orden).toBeGreaterThan(Math.max(...sim.itemsDe(slug).filter((i) => i.id !== creado.id).map((i) => i.orden)));

      // Editar.
      await page.locator(`li.fila[data-item="${creado.id}"]`).getByRole('link', { name: 'Editar' }).click();
      await expect(page.locator('#nombre')).toHaveValue('Nuevo de prueba');
      await page.locator('#nombre').fill('Nuevo de prueba (editado)');
      await page.locator('#precio').fill('20000');
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(page.locator('.cartel')).toHaveText('Cambios guardados.');
      expect(creado).toMatchObject({ nombre: 'Nuevo de prueba (editado)', precio: 20000 });

      // Se ve en la página pública.
      await page.goto(`${base}/catalogo`);
      await expect(page.locator(`.item[data-item="${creado.id}"] .item__nombre`)).toHaveText('Nuevo de prueba (editado)');
      await expect(page.locator(`.item[data-item="${creado.id}"] .item__precio strong`)).toHaveText('$ 20.000');
      expect(sim.borrados).toHaveLength(0);
    });

    test('versiones anteriores: cada cambio guarda la anterior y "Usar esta versión" la recupera', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const textos = { ...sim.moduloDe(slug).textos, ...sim.rubros.find((r) => r.id === negocio.rubro_id)!.textos };
      const item = sim.itemsDe(slug)[0];
      const original = { nombre: item.nombre, precio: item.precio, descripcion: item.descripcion };
      await ingresar(page, sim, slug);
      await irA(page, 'Otros productos');
      await page.locator(`li.fila[data-item="${item.id}"]`).getByRole('link', { name: 'Editar' }).click();
      const versiones = page.locator('[data-prueba="versiones"] .version');
      await expect(page.locator('#nombre')).toHaveValue(original.nombre);
      await expect(versiones).toHaveCount(0);

      // Dos cambios seguidos: quedan dos versiones anteriores.
      await page.locator('#nombre').fill('Nombre cambiado una vez');
      await page.locator('#precio').fill('111');
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(versiones).toHaveCount(1);
      await page.locator('#nombre').fill('Nombre cambiado dos veces');
      await page.locator('#descripcion').fill('Descripción nueva.');
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(versiones).toHaveCount(2);
      await expect(versiones.nth(0)).toContainText('Nombre cambiado una vez');
      await expect(versiones.nth(1)).toContainText(original.nombre);

      // Volver a la versión original (la más vieja).
      await versiones.nth(1).getByRole('button', { name: 'Usar esta versión' }).click();
      await expect(page.locator('#nombre')).toHaveValue(original.nombre);
      expect(item).toMatchObject(original);
      // Tampoco se pierde la que había antes de volver: ahora hay tres versiones.
      await expect(versiones).toHaveCount(3);
      await expect(versiones.nth(0)).toContainText('Nombre cambiado dos veces');
      const guardadas = sim.historial.filter((h) => h.fila_id === item.id);
      expect(guardadas.map((h) => h.datos.nombre)).toEqual([original.nombre, 'Nombre cambiado una vez', 'Nombre cambiado dos veces']);
    });

    test('borrar manda a la papelera (no borra) y "Restaurar" lo devuelve', async ({ page, browser }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const textos = { ...sim.moduloDe(slug).textos, ...sim.rubros.find((r) => r.id === negocio.rubro_id)!.textos };
      const items = sim.itemsDe(slug);
      const item = items[0];
      // Una persona cualquiera, sin sesión, mirando la página pública.
      const visitante = await (await browser.newContext()).newPage();
      await sim.instalar(visitante);

      await ingresar(page, sim, slug);
      await irA(page, 'Otros productos');
      await expect(page.locator('li.fila')).toHaveCount(items.length);

      // Borrar.
      await page.locator(`li.fila[data-item="${item.id}"]`).getByRole('button', { name: 'Borrar' }).click();
      await expect(page.locator('li.fila')).toHaveCount(items.length - 1);
      await expect(page.getByRole('button', { name: 'Papelera (1)' })).toBeVisible();
      expect(item.borrado_en).not.toBeNull();
      expect(sim.items).toContain(item); // sigue en la base
      expect(sim.borrados).toHaveLength(0); // nunca se mandó un DELETE
      expect(sim.historial.at(-1)).toMatchObject({ fila_id: item.id, accion: 'borrado' });
      await visitante.goto(`${base}/catalogo`);
      await expect(visitante.locator('.item')).toHaveCount(items.length - 1);
      await expect(visitante.locator(`.item[data-item="${item.id}"]`)).toHaveCount(0);

      // Papelera -> Restaurar.
      await page.getByRole('button', { name: 'Papelera (1)' }).click();
      await expect(page.locator(`li.fila[data-item="${item.id}"]`)).toContainText(item.nombre);
      await page.locator(`li.fila[data-item="${item.id}"]`).getByRole('button', { name: 'Restaurar' }).click();
      await expect(page.getByRole('button', { name: 'Papelera (0)' })).toBeVisible();
      expect(item.borrado_en).toBeNull();
      expect(sim.historial.at(-1)).toMatchObject({ fila_id: item.id, accion: 'recuperado' });
      await visitante.reload();
      await expect(visitante.locator(`.item[data-item="${item.id}"]`)).toBeVisible();
      await visitante.context().close();
    });

    test('ordenar con las flechas, destacar y ocultar', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const textos = { ...sim.moduloDe(slug).textos, ...sim.rubros.find((r) => r.id === negocio.rubro_id)!.textos };
      const [primero, segundo, tercero, cuarto] = sim.itemsDe(slug);
      await ingresar(page, sim, slug);
      await irA(page, 'Otros productos');
      const nombres = page.locator('li.fila .fila__nombre');
      await expect(nombres.first()).toHaveText(primero.nombre);
      await expect(page.getByRole('button', { name: `Subir ${primero.nombre}` })).toBeDisabled();

      // Bajar el primero: queda segundo.
      await page.getByRole('button', { name: `Bajar ${primero.nombre}` }).click();
      await expect(nombres.nth(0)).toHaveText(segundo.nombre);
      await expect(nombres.nth(1)).toHaveText(primero.nombre);
      await expect.poll(() => sim.itemsDe(slug).map((i) => i.nombre).slice(0, 3)).toEqual([segundo.nombre, primero.nombre, tercero.nombre]);
      // Subirlo de nuevo.
      await page.getByRole('button', { name: `Subir ${primero.nombre}` }).click();
      await expect(nombres.nth(0)).toHaveText(primero.nombre);

      // Destacar el cuarto (los tres primeros ya vienen destacados).
      await page.locator(`li.fila[data-item="${cuarto.id}"]`).getByRole('button', { name: 'Destacar' }).click();
      await expect.poll(() => cuarto.destacado).toBe(true);
      // Ordenar y destacar NO generan versiones anteriores.
      expect(sim.historial).toHaveLength(0);

      // Ocultar: sigue en la lista del dueño, pero no en la página.
      await page.locator(`li.fila[data-item="${segundo.id}"]`).getByRole('button', { name: 'Ocultar' }).click();
      await expect(page.locator(`li.fila[data-item="${segundo.id}"]`)).toContainText('Oculto');
      expect(segundo.activo).toBe(false);
    });

    test('pedidos: estados del módulo, resumen de mañana, papelera y restaurar', async ({ page }) => {
      const sim = await preparar(page);
      const mod = sim.moduloDe(slug);
      const [uno, dos] = sim.itemsDe(slug);
      const renglon = (i: any, cantidad: number) => ({ item_id: i.id, nombre: i.nombre, cantidad, precio: i.precio, unidad: i.unidad });
      const paraManana = sim.agregarPedido(slug, { nombre: 'Ana de Prueba', fecha: manana(), hora: '10:00', items: [renglon(uno, 2)] });
      sim.agregarPedido(slug, { nombre: 'Beto de Prueba', fecha: manana(), hora: '16:30', items: [renglon(uno, 1), renglon(dos, 3)] });
      const viejo = sim.agregarPedido(slug, { nombre: 'Carla de Prueba', notas: 'Sin apuro.' });
      // Un pedido de OTRO negocio: no tiene que aparecer nunca.
      sim.agregarPedido('demo-panaderia', { nombre: 'Cliente de otro negocio' });

      await ingresar(page, sim, slug);
      await expect(page.locator('article.pedido')).toHaveCount(3);
      await expect(page.getByText('Cliente de otro negocio')).toHaveCount(0);
      await sinDesborde(page);

      // Resumen de mañana, según el módulo.
      const resumen = page.locator('[data-prueba="manana"]');
      if (mod.config.manana === 'preparar') {
        await expect(resumen.locator('h2')).toHaveText('Qué hay que preparar para mañana');
        await expect(resumen.locator('li', { hasText: uno.nombre })).toContainText('3'); // 2 + 1
        await expect(resumen.locator('li', { hasText: dos.nombre })).toContainText('3');
      } else if (mod.config.manana === 'agenda') {
        await expect(resumen.locator('h2')).toHaveText('Turnos de mañana');
        await expect(resumen.locator('li')).toHaveCount(2);
        await expect(resumen.locator('li').first()).toContainText('10:00');
        await expect(resumen.locator('li').first()).toContainText('Ana de Prueba');
      } else {
        await expect(resumen).toHaveCount(0);
      }

      // Los estados son los del módulo (pendiente, listo, entregado o sus equivalentes).
      const tarjeta = page.locator(`article.pedido[data-pedido="${paraManana.id}"]`);
      await expect(tarjeta.locator('select option')).toHaveText(mod.estados.map((e: any) => e.nombre));
      const ultimo = mod.estados.filter((e: any) => e.id !== 'cancelado').at(-1);
      await tarjeta.locator('select').selectOption(ultimo.id);
      await expect(tarjeta.locator('.marca')).toHaveText(ultimo.nombre);
      expect(paraManana.estado).toBe(ultimo.id);

      // Borrar -> papelera -> restaurar.
      await page.locator(`article.pedido[data-pedido="${viejo.id}"]`).getByRole('button', { name: 'Borrar' }).click();
      await expect(page.locator('article.pedido')).toHaveCount(2);
      expect(viejo.borrado_en).not.toBeNull();
      await page.getByRole('button', { name: 'Papelera (1)' }).click();
      await expect(page.locator('article.pedido')).toHaveCount(1);
      await page.locator(`article.pedido[data-pedido="${viejo.id}"]`).getByRole('button', { name: 'Restaurar' }).click();
      await expect(page.getByRole('button', { name: 'Papelera (0)' })).toBeVisible();
      expect(viejo.borrado_en).toBeNull();
      expect(sim.pedidos).toHaveLength(4);
      expect(sim.borrados).toHaveLength(0);
    });
  });
}

test('las categorías que ya usa están a la vista y se eligen con un toque', async ({ page }) => {
  const sim = await preparar(page);
  await ingresar(page, sim, 'heladeria');
  await page.goto('/admin/items/nuevo');
  const usadas = [...new Set(sim.itemsDe('heladeria').map((i) => i.categoria).filter(Boolean))];
  const botones = page.locator('[data-prueba="categorias"] button');
  await expect(botones).toHaveText(usadas as string[]);
  await botones.last().click();
  await expect(page.locator('#categoria')).toHaveValue(usadas.at(-1)!);
  await expect(botones.last()).toHaveAttribute('aria-pressed', 'true');
  await sinDesborde(page);
  await page.screenshot({ path: 'pruebas/capturas/categorias.png', fullPage: true });
  await page.locator('#nombre').fill('Prueba de categoría');
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('.cartel')).toBeVisible();
  expect(sim.itemsDe('heladeria').find((i) => i.nombre === 'Prueba de categoría')!.categoria).toBe(usadas.at(-1));
});
