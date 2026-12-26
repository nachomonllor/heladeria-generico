// AJUSTES: respaldo en JSON, acciones masivas (BORRAR), contraseña y link de acceso directo.
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { CASOS, CLAVE, ingresar, irA, preparar, sinDesborde } from './ayudas';

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('acción masiva: exige escribir BORRAR, descarga un respaldo antes y manda todo a la papelera', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const items = sim.items.filter((i) => i.negocio_id === sim.negocio(slug).id);
      sim.agregarPedido(slug, { nombre: 'Pedido uno' });
      sim.agregarPedido(slug, { nombre: 'Pedido dos' });
      await ingresar(page, sim, slug);
      await irA(page, 'Ajustes');
      await sinDesborde(page);

      // Sin escribir BORRAR (exacto, en mayúsculas) el botón no se puede tocar.
      await page.locator('[data-prueba="vaciar-items"]').click();
      const confirmar = page.locator('[data-prueba="confirmar-si"]');
      const campo = page.locator('[data-prueba="confirmar"] input');
      await expect(confirmar).toBeDisabled();
      for (const intento of ['borrar', 'BORRA', 'BORRAR ', 'si']) {
        await campo.fill(intento);
        await expect(confirmar).toBeDisabled();
      }
      // "Cancelar" no hace nada.
      await page.getByRole('button', { name: 'Cancelar' }).click();
      await expect(page.locator('[data-prueba="confirmar"]')).toHaveCount(0);
      expect(sim.itemsDe(slug).every((i) => !i.borrado_en)).toBe(true);
      expect(sim.llamadasA('PATCH', '/rest/v1/items')).toHaveLength(0);

      // Con BORRAR: primero baja el respaldo y después manda todo a la papelera.
      await page.locator('[data-prueba="vaciar-items"]').click();
      await campo.fill('BORRAR');
      await expect(confirmar).toBeEnabled();
      const descarga = page.waitForEvent('download');
      await confirmar.click();
      const archivo = await descarga;
      expect(archivo.suggestedFilename()).toMatch(new RegExp(`^respaldo-${slug}-\\d{4}-\\d{2}-\\d{2}\\.json$`));
      const respaldo = JSON.parse(readFileSync(await archivo.path(), 'utf8'));
      // El respaldo tiene todo como estaba ANTES de la acción (nada en la papelera todavía).
      expect(respaldo.formato).toBe('plataforma-negocios');
      expect(respaldo.negocio.id).toBe(negocio.id);
      expect(respaldo.items).toHaveLength(items.length);
      expect(respaldo.items.every((i: any) => i.borrado_en === null)).toBe(true);
      expect(respaldo.pedidos).toHaveLength(2);

      await expect(page.locator('.cartel')).toContainText(`${items.length} a la papelera`);
      // Todo fue a la papelera con UPDATE: sigue en la base y no hubo ningún DELETE.
      expect(sim.items.filter((i) => i.negocio_id === negocio.id)).toHaveLength(items.length);
      expect(items.every((i) => !!i.borrado_en)).toBe(true);
      expect(sim.borrados).toHaveLength(0);
      // Los pedidos no se tocaron.
      expect(sim.pedidos.every((p) => !p.borrado_en)).toBe(true);

      // Se pueden restaurar uno por uno desde la papelera.
      const textos = { ...sim.moduloDe(slug).textos, ...sim.rubros.find((r) => r.id === negocio.rubro_id)!.textos };
      await page.locator('.cartel').click();
      await irA(page, 'Otros productos');
      await page.getByRole('button', { name: `Papelera (${sim.itemsDe(slug).length})` }).click();
      await page.locator(`li.fila[data-item="${items[0].id}"]`).getByRole('button', { name: 'Restaurar' }).click();
      await expect(page.getByRole('button', { name: 'En mi página (1)' })).toBeVisible();

      // Lo mismo con los pedidos.
      await page.locator('.cartel').click();
      await irA(page, 'Ajustes');
      await page.locator('[data-prueba="vaciar-pedidos"]').click();
      await page.locator('[data-prueba="confirmar"] input').fill('BORRAR');
      const segunda = page.waitForEvent('download');
      await page.locator('[data-prueba="confirmar-si"]').click();
      const otro = JSON.parse(readFileSync(await (await segunda).path(), 'utf8'));
      expect(otro.pedidos.every((p: any) => p.borrado_en === null)).toBe(true);
      await expect(page.locator('.cartel')).toContainText('2 a la papelera');
      expect(sim.pedidos).toHaveLength(2);
      expect(sim.pedidos.every((p) => !!p.borrado_en)).toBe(true);
      expect(sim.borrados).toHaveLength(0);
    });

    test('respaldo: se descarga en JSON con la papelera incluida y se puede restaurar', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const [uno, dos, tres] = sim.itemsDe(slug);
      const original = { nombre: negocio.nombre, uno: uno.nombre, precio: uno.precio };
      dos.borrado_en = new Date().toISOString(); // ya estaba en la papelera
      sim.agregarPedido(slug, { nombre: 'Pedido en la papelera', borrado_en: new Date().toISOString() });
      await ingresar(page, sim, slug);
      await irA(page, 'Ajustes');

      const descarga = page.waitForEvent('download');
      await page.locator('[data-prueba="descargar-respaldo"]').click();
      const archivo = await descarga;
      const ruta = await archivo.path();
      const respaldo = JSON.parse(readFileSync(ruta, 'utf8'));
      expect(respaldo.items).toHaveLength(sim.items.filter((i) => i.negocio_id === sim.negocio(slug).id).length);
      expect(respaldo.items.find((i: any) => i.id === dos.id).borrado_en).not.toBeNull();
      expect(respaldo.pedidos).toHaveLength(1);
      expect(respaldo.pedidos[0].borrado_en).not.toBeNull();
      expect(Array.isArray(respaldo.historial)).toBe(true);

      // Después del respaldo las cosas cambian (como si el dueño se hubiera equivocado).
      negocio.nombre = 'Nombre roto';
      uno.nombre = 'Producto roto';
      uno.precio = 1;
      dos.borrado_en = null;
      tres.borrado_en = new Date().toISOString();

      // Restaurar el respaldo deja todo como estaba, papelera incluida.
      await page.locator('[data-prueba="restaurar-respaldo"]').setInputFiles(ruta);
      await expect(page.locator('.cartel')).toContainText('Respaldo restaurado');
      expect(negocio.nombre).toBe(original.nombre);
      expect(uno).toMatchObject({ nombre: original.uno, precio: original.precio });
      expect(dos.borrado_en).not.toBeNull();
      expect(tres.borrado_en).toBeNull();
      await expect(page.locator('.barra__titulo')).toContainText(original.nombre);
      // Lo que había antes de restaurar también quedó guardado como versión anterior.
      expect(sim.historial.some((h) => h.datos.nombre === 'Producto roto')).toBe(true);
      expect(sim.borrados).toHaveLength(0);

      // Un archivo cualquiera o el respaldo de otro negocio no se aceptan.
      await page.locator('.cartel').click();
      await page.locator('[data-prueba="restaurar-respaldo"]').setInputFiles({ name: 'cualquiera.json', mimeType: 'application/json', buffer: Buffer.from('{"hola":1}') });
      await expect(page.locator('.cartel--error')).toHaveText('Ese archivo no es un respaldo de esta página.');
      await page.locator('.cartel').click();
      const ajeno = { ...respaldo, negocio: { ...respaldo.negocio, id: sim.negocio('demo-panaderia').id } };
      await page.locator('[data-prueba="restaurar-respaldo"]').setInputFiles({ name: 'ajeno.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(ajeno)) });
      await expect(page.locator('.cartel--error')).toHaveText('Ese respaldo es de otro negocio.');
    });

    test('cambiar la contraseña y link de acceso directo', async ({ page, browser }) => {
      const sim = await preparar(page);
      const dueno = await ingresar(page, sim, slug);
      await irA(page, 'Ajustes');

      // El aviso de que el link NO está encriptado y no se comparte está siempre a la vista.
      const aviso = page.locator('.nota--alerta');
      await expect(aviso).toContainText('NO está encriptado');
      await expect(aviso).toContainText('No lo compartas');

      // Con la contraseña equivocada no arma nada.
      await page.locator('#clave-actual').fill('no-es');
      await page.getByRole('button', { name: 'Armar mi link' }).click();
      await expect(page.locator('.cartel--error')).toHaveText('Esa no es tu contraseña actual.');
      await expect(page.locator('[data-prueba="enlace-directo"]')).toHaveCount(0);

      // Con la correcta arma /<slug>/admin/ingresar#acceso=<base64url(email\ncontraseña)>.
      await page.locator('.cartel').click();
      await page.locator('#clave-actual').fill(CLAVE);
      await page.getByRole('button', { name: 'Armar mi link' }).click();
      const enlace = await page.locator('[data-prueba="enlace-directo"]').inputValue();
      expect(enlace).toMatch(new RegExp(`^http://localhost:4321${base}/admin/ingresar#acceso=[A-Za-z0-9_-]+$`));
      expect(Buffer.from(enlace.split('#acceso=')[1], 'base64url').toString('utf8')).toBe(`${dueno.email}\n${CLAVE}`);
      await page.getByRole('button', { name: 'Copiar link' }).click();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(enlace);

      // En otro navegador (sin sesión), el link entra solo y limpia la barra de direcciones.
      const otro = await (await browser.newContext()).newPage();
      await sim.instalar(otro);
      await otro.goto(enlace);
      await expect(otro.locator('.barra__titulo')).toContainText(sim.negocio(slug).nombre);
      await expect(otro).toHaveURL(new RegExp(`${base}/admin$`));
      expect(await otro.evaluate(() => location.hash)).toBe('');
      // Volviendo atrás tampoco queda el código en el historial.
      await otro.goBack();
      expect(otro.url()).not.toContain('acceso=');
      await otro.context().close();

      // Cambiar la contraseña: las dos tienen que coincidir y tener 8 o más.
      await page.locator('#clave-nueva').fill('corta');
      await page.locator('#clave-repetida').fill('corta');
      await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
      await expect(page.locator('.cartel--error')).toContainText('al menos 8');
      await page.locator('.cartel').click();
      await page.locator('#clave-nueva').fill('otra-clave-nueva-456');
      await page.locator('#clave-repetida').fill('otra-distinta-789');
      await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
      await expect(page.locator('.cartel--error')).toContainText('no son iguales');
      expect(dueno.clave).toBe(CLAVE);
      await page.locator('.cartel').click();
      await page.locator('#clave-repetida').fill('otra-clave-nueva-456');
      await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
      await expect(page.locator('.cartel')).toContainText('Contraseña cambiada');
      expect(dueno.clave).toBe('otra-clave-nueva-456');
      await expect(page.locator('[data-prueba="enlace-directo"]')).toHaveCount(0);

      // El link viejo quedó anulado: ya no entra.
      const tercero = await (await browser.newContext()).newPage();
      await sim.instalar(tercero);
      await tercero.goto(enlace);
      await expect(tercero.getByRole('alert')).toContainText('El link de acceso ya no sirve');
      expect(await tercero.evaluate(() => location.hash)).toBe('');
      await expect(tercero.locator('.barra__titulo')).toHaveCount(0);
      await tercero.context().close();
    });
  });
}
