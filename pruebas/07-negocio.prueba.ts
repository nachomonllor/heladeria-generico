// MI NEGOCIO: todos los datos y textos editables por el dueño, con sus versiones anteriores.
import { expect, test } from '@playwright/test';
import { CASOS, imagenPng, ingresar, irA, medidasDe, preparar, sinDesborde } from './ayudas';

for (const { modulo, slug, base } of CASOS) {
  test.describe(`${modulo} · ${slug}`, () => {
    test('editar los datos del negocio: nombre, contacto, textos, horarios, preguntas, moneda, precios y logo', async ({ page }) => {
      const sim = await preparar(page);
      const negocio = sim.negocio(slug);
      const original = negocio.nombre;
      await ingresar(page, sim, slug);
      await irA(page, 'Mi negocio');
      await expect(page.locator('#nombre')).toHaveValue(original);
      await sinDesborde(page);

      await page.locator('#nombre').fill('Negocio Renombrado');
      await page.locator('#whatsapp').fill('+54 9 11 2222-3333');
      await page.locator('#telefono').fill('11 2222-3333');
      await page.locator('#direccion').fill('Avenida Inventada 456');
      await page.locator('#localidad').fill('Villa Prueba');
      await page.locator('#instagram').fill('@negocio.renombrado');
      await page.locator('#moneda').selectOption('US$');
      await page.locator('#texto-eslogan').fill('Frase nueva escrita por el dueño');
      await page.locator('#texto-titulo_formulario').fill('Escribinos por acá');
      // Horarios: cambiar el primero, quitar el último y agregar uno.
      await page.getByLabel('Horario, fila 1').fill('8 a 20 h');
      await page.getByRole('button', { name: 'Quitar fila 3' }).click();
      await page.getByRole('button', { name: '+ Agregar horario' }).click();
      await page.getByLabel('Días, fila 3').fill('Feriados');
      await page.getByLabel('Horario, fila 3').fill('10 a 13 h');
      // Preguntas frecuentes: agregar una.
      await page.getByRole('button', { name: '+ Agregar pregunta' }).click();
      await page.getByLabel(`Pregunta ${negocio.preguntas.length + 1}`).fill('¿Tienen estacionamiento?');
      await page.getByLabel(`Respuesta ${negocio.preguntas.length + 1}`).fill('Sí, en la puerta.');

      // Logo: se sube una imagen (se achica) y deja de usar las iniciales.
      await page.locator('[data-prueba="logo"]').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: imagenPng(1200, 1200, [30, 120, 90]) });
      await expect(page.locator('.cartel')).toContainText('Logo listo');
      const logo = [...sim.archivos.keys()][0];
      expect(logo).toMatch(new RegExp(`^${negocio.id}/logo/`));
      expect(await medidasDe(page, sim, logo)).toEqual({ ancho: 512, alto: 512, tipo: 'image/webp' });

      await page.locator('.cartel').click();
      await page.getByRole('button', { name: 'Guardar cambios' }).click();
      await expect(page.locator('.cartel')).toHaveText('Cambios guardados. Ya se ven en tu página.');
      expect(negocio).toMatchObject({
        nombre: 'Negocio Renombrado', whatsapp: '5491122223333', telefono: '11 2222-3333', direccion: 'Avenida Inventada 456',
        localidad: 'Villa Prueba', instagram: '@negocio.renombrado', moneda: 'US$', usar_iniciales: false,
      });
      expect(negocio.logo_url).toContain(logo);
      expect(negocio.textos).toMatchObject({ eslogan: 'Frase nueva escrita por el dueño', titulo_formulario: 'Escribinos por acá' });
      expect(negocio.horarios).toEqual([
        { dias: 'Lunes a viernes', horas: '8 a 20 h' }, { dias: 'Sábados', horas: '9 a 14 h' }, { dias: 'Feriados', horas: '10 a 13 h' },
      ]);
      expect(negocio.preguntas.at(-1)).toEqual({ pregunta: '¿Tienen estacionamiento?', respuesta: 'Sí, en la puerta.' });
      // El dueño no puede cambiar ni el slug ni el rubro: ni siquiera se mandan.
      const enviado = sim.llamadasA('PATCH', '/rest/v1/negocios').at(-1)!.cuerpo;
      expect(Object.keys(enviado)).not.toEqual(expect.arrayContaining(['slug']));
      expect(Object.keys(enviado)).not.toEqual(expect.arrayContaining(['rubro_id']));

      // Todo se ve en la página pública.
      await page.goto(`${base}/`);
      await expect(page.locator('.encabezado__nombre')).toHaveText('Negocio Renombrado');
      await expect(page.locator('h1')).toHaveText('Frase nueva escrita por el dueño');
      await expect(page.locator('.encabezado img.logo__imagen')).toHaveAttribute('src', new RegExp(logo));
      if (sim.itemsDe(slug).slice(0, 3).some((i) => i.precio)) {
        await expect(page.locator('.item__precio strong').first()).toContainText('US$');
      }
      await expect(page).toHaveTitle('Negocio Renombrado');
      await page.goto(`${base}/contacto`);
      await expect(page.locator('.contacto a.boton--whatsapp')).toHaveAttribute('href', /^https:\/\/wa\.me\/5491122223333/);
      await expect(page.locator('[data-prueba="mapa"]')).toHaveAttribute('href', new RegExp(encodeURIComponent('Avenida Inventada 456, Villa Prueba')));
      await expect(page.locator('.horarios dt', { hasText: /^Feriados$/ })).toBeVisible();
      await expect(page.getByText('¿Tienen estacionamiento?')).toBeVisible();
      await page.goto(`${base}/pedir`);
      await expect(page.locator('h1')).toHaveText('Escribinos por acá');

      // Ocultar los precios.
      await page.goto(`${base}/admin/negocio`);
      await page.getByLabel('Mostrar los precios en mi página').uncheck();
      await page.getByRole('button', { name: 'Guardar cambios' }).click();
      await expect(page.locator('.cartel')).toBeVisible();
      expect(negocio.mostrar_precios).toBe(false);

      // Versiones anteriores del negocio: volver a la primera recupera el nombre original.
      const versiones = page.locator('[data-prueba="versiones-negocio"] .version');
      await expect(versiones).toHaveCount(2);
      await expect(versiones.last()).toContainText(original);
      await page.locator('.cartel').click();
      await versiones.last().getByRole('button', { name: 'Usar esta versión' }).click();
      await expect(page.locator('#nombre')).toHaveValue(original);
      expect(negocio).toMatchObject({ nombre: original, moneda: '$', mostrar_precios: true, whatsapp: '5491100000000' });
      await expect(versiones).toHaveCount(3);
      expect(sim.borrados).toHaveLength(0);
    });
  });
}
