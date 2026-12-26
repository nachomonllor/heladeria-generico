/**
 * Genera el manual del dueño en PDF, con capturas reales del panel.
 * Los pasos salen de src/app/admin/admin-ayuda/temas.ts, igual que la Ayuda:
 * si cambia el panel o un texto, se corre de nuevo y queda al día.
 * Los datos de las capturas son inventados (Supabase simulado).
 */
import { Locator, Page, expect, test } from '@playwright/test';
import { TEMAS, Tema } from '../src/app/admin/admin-ayuda/temas';
import { ingresar, irA, preparar } from '../pruebas/ayudas';

const tema = (id: string): Tema => TEMAS.find((t) => t.id === id)!;

/** Círculos rojos con el número del paso, sobre lo que hay que tocar. */
async function marcar(marcas: [number, Locator][]): Promise<void> {
  for (const [numero, donde] of marcas) {
    await donde.evaluate((e, n) => {
      const r = e.getBoundingClientRect();
      const capa = document.createElement('div');
      capa.className = 'marca-manual';
      capa.style.cssText = `position:absolute;z-index:999;pointer-events:none;left:${r.left + scrollX - 5}px;top:${r.top + scrollY - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:3px solid #d3261a;border-radius:14px`;
      const alBorde = r.right > innerWidth - 20;
      capa.innerHTML = `<b style="position:absolute;${alBorde ? 'left:-13px' : 'right:-13px'};top:-14px;width:28px;height:28px;border-radius:50%;background:#d3261a;color:#fff;font:800 16px/28px Arial;text-align:center">${n}</b>`;
      document.body.append(capa);
    }, numero);
  }
}

/** Foto de una parte de la pantalla: desde un elemento hasta otro. */
async function captura(page: Page, desde: Locator, hasta: Locator, marcas: [number, Locator][]): Promise<string> {
  await marcar(marcas);
  const [a, b] = await Promise.all([desde, hasta].map((l) => l.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return { arriba: r.top + scrollY, abajo: r.bottom + scrollY };
  })));
  const alto = Math.min(b.abajo - a.arriba + 36, 620);
  const imagen = await page.screenshot({ fullPage: true, clip: { x: 0, y: Math.max(0, a.arriba - 20), width: 390, height: alto } });
  await page.evaluate(() => document.querySelectorAll('.marca-manual').forEach((m) => m.remove()));
  return `data:image/png;base64,${imagen.toString('base64')}`;
}

/** Hora fija de ayer, para que las capturas salgan siempre iguales. */
const ayerALas = (hora: string) => {
  const dia = new Date(Date.now() - 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
  return new Date(`${dia}T${hora}:00-03:00`).toISOString();
};

const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const VOLVER = '<a class="volver" href="#indice">↑ Volver al índice</a>';

function pagina(t: Tema, imagen: string, numero: number): string {
  return `<section class="hoja" id="tema-${numero}"><h2><span>${numero}</span>${escapar(t.titulo)}</h2>
    <ol>${t.pasos.map((p) => `<li>${escapar(p)}</li>`).join('')}</ol>
    ${t.nota ? `<p class="nota">${escapar(t.nota)}</p>` : ''}
    ${imagen ? `<div class="marco"><img src="${imagen}"></div>` : ''}${VOLVER}</section>`;
}

test('manual en PDF', async ({ page, browser }) => {
  const sim = await preparar(page);
  const n = sim.negocio('heladeria');
  n.nombre = 'Tu Heladería';
  // Fuera del panel la barra de abajo y el menú fijo taparían las capturas largas.
  const quieto = () => page.addStyleTag({ content: '.menu,.guardar{position:static!important}.cartel{display:none!important}' });
  const [, medio, kilo] = sim.itemsDe('heladeria', 'tamano');
  sim.pedidos.push({
    id: 'pedido-de-ejemplo', negocio_id: n.id, tipo: 'pedido', nombre: 'Ana (ejemplo)', telefono: '11 5555 0000',
    fecha: null, hora: '21:00', modalidad: 'retiro', direccion: '', notas: '', estado: 'pendiente', borrado_en: null,
    creado_en: ayerALas('20:30'), total_estimado: medio.precio * 2 + kilo.precio,
    items: [
      { item_id: medio.id, nombre: medio.nombre, unidad: medio.unidad, precio: medio.precio, cantidad: 2, gustos: ['Dulce de leche', 'Limón'] },
      { item_id: kilo.id, nombre: kilo.nombre, unidad: kilo.unidad, precio: kilo.precio, cantidad: 1, gustos: ['Chocolate', 'Vainilla', 'Frutilla'] },
    ],
  } as any);
  for (let i = 0; i < 48; i++) {
    sim.visitas.push({ negocio_id: n.id, ruta: '/', origen: 'Instagram', celular: i % 6 !== 0, creado_en: ayerALas('19:00') } as any);
  }

  const hojas: [string, string][] = [];
  const menu = (nombre: string) => page.locator('nav.menu').getByRole('link', { name: nombre, exact: true });
  const barra = page.locator('.barra');

  // Entrar
  await page.goto('/admin/ingresar');
  await quieto();
  const caja = page.locator('.ingreso__caja');
  hojas.push(['entrar', await captura(page, caja, caja, [[2, page.locator('#email')], [3, page.getByRole('button', { name: 'Entrar' })]])]);

  await ingresar(page, sim, 'heladeria');
  await quieto();

  // Pedidos
  const pedido = page.locator('.pedido').first();
  await expect(pedido).toBeVisible();
  hojas.push(['ver-pedidos', await captura(page, page.locator('.pastillas'), pedido, [[2, pedido.locator('.pedido__items')], [3, page.locator('.pastillas .chip').nth(1)]])]);
  hojas.push(['estado-pedido', await captura(page, pedido, pedido, [[2, pedido.locator('select')]])]);

  // Gustos
  await irA(page, 'Gustos');
  const fila = page.locator('li.fila').first();
  await expect(fila).toBeVisible();
  const boton = (nombre: string) => fila.getByText(nombre, { exact: true });
  hojas.push(['agotado', await captura(page, barra, fila, [[1, menu('Gustos')], [2, boton('Se terminó')], [3, boton('Hasta ½ kg')], [4, boton('Hay')]])]);
  await boton('Más opciones').click();
  const borrar = await captura(page, page.locator('.pastillas').first(), fila, [[2, boton('Borrar')], [3, page.locator('.pastillas .chip').nth(1)]]);
  const foto = await captura(page, fila, fila, [[2, fila.locator('label.boton')]]);
  await page.getByRole('link', { name: /Agregar gusto/ }).click();
  await page.locator('#nombre').fill('Pistacho');
  await page.locator('#categoria').fill('Cremas');
  await page.locator('h1').click();
  // Se achica la descripción para que entren todos los campos en una captura.
  await page.addStyleTag({ content: '#descripcion{min-height:0!important;height:52px!important}.campo__ayuda{display:none!important}' });
  hojas.push(['agregar', await captura(page, page.locator('#nombre').locator('..'), page.locator('.foto'), [[2, page.locator('#nombre')], [4, page.locator('.foto__botones label.boton')]])]);
  hojas.push(['foto', foto], ['borrar', borrar]);

  // Tamaños
  await irA(page, 'Tamaños');
  await page.locator('li.fila').nth(1).getByText('Editar', { exact: true }).click();
  await expect(page.locator('#precio')).toBeVisible();
  hojas.push(['precio', await captura(page, page.locator('#nombre').locator('..'), page.locator('#precio').locator('..'), [[3, page.locator('#precio')]])]);
  hojas.push(['tamanos', await captura(page, page.locator('#precio').locator('..'), page.locator('#max-gustos').locator('..'), [[3, page.locator('#gramos')], [3, page.locator('#max-gustos')]])]);

  // Mi negocio (recarga para sacar los estilos de recién)
  await page.goto('/admin');
  if (await page.locator('#email').isVisible().catch(() => false)) await ingresar(page, sim, 'heladeria');
  await quieto();
  await irA(page, 'Mi negocio');
  const bloque = (titulo: string) => page.locator('section.seccion').filter({ has: page.getByRole('heading', { name: titulo, exact: true }) });
  await expect(bloque('Horarios')).toBeVisible();
  hojas.push(['horarios', await captura(page, bloque('Horarios'), bloque('Horarios'), [[2, bloque('Horarios').locator('.entrada').first()]])]);
  hojas.push(['whatsapp', await captura(page, bloque('Datos y contacto'), page.locator('#whatsapp').locator('..'), [[2, page.locator('#whatsapp')]])]);
  hojas.push(['portada', await captura(page, bloque('Foto grande del inicio'), bloque('Foto grande del inicio'), [[2, bloque('Foto grande del inicio').locator('label.boton')]])]);

  // Resumen y respaldo
  await irA(page, 'Resumen');
  await expect(page.locator('[data-prueba="numeros"]')).toBeVisible();
  hojas.push(['resumen', await captura(page, page.locator('.cabecera'), page.locator('[data-prueba="numeros"]'), [[2, page.locator('.pastillas .chip').first()], [4, page.getByRole('button', { name: 'Copiar resumen' })]])]);
  await irA(page, 'Ajustes');
  const respaldo = bloque('Respaldo');
  hojas.push(['respaldo', await captura(page, respaldo, respaldo, [[2, page.locator('[data-prueba="descargar-respaldo"]')]])]);

  // Ayuda
  await irA(page, 'Ayuda');
  await page.getByLabel('Tu pregunta').fill('se me termino el limon');
  await page.getByRole('button', { name: 'Preguntar' }).click();
  await page.waitForTimeout(200);
  const ayuda = await captura(page, page.locator('.globo'), page.locator('[data-prueba="respuesta"]'), []);

  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Manual de tu página</title><style>
    @page { size: 110mm 195mm; margin: 0 }
    * { box-sizing: border-box; margin: 0 }
    body { font: 12.5pt/1.42 Inter, Arial, sans-serif; color: #1d1b20 }
    .hoja { position: relative; width: 110mm; height: 194.8mm; padding: 9mm 8mm 8mm; display: flex; flex-direction: column; gap: 3.2mm; break-after: page; overflow: hidden }
    .hoja:last-child { break-after: auto }
    h1 { font-size: 27pt; line-height: 1.1 } h2 { font-size: 17pt; line-height: 1.2; display: flex; gap: 3mm; align-items: flex-start }
    h2 span { flex: none; min-width: 9mm; height: 9mm; padding: 0 1.5mm; border-radius: 5mm; background: #1d1b20; color: #fff; font-size: 13pt; line-height: 9mm; text-align: center }
    ol { padding-left: 7mm; display: grid; gap: 1.6mm } li::marker { font-weight: 800; color: #d3261a }
    .nota { padding: 2.2mm 3mm; border-left: 1.2mm solid #1d1b20; background: #f1f1f3; font-size: 11.5pt }
    .marco { flex: 0 1 auto; min-height: 0; margin: auto 0; display: flex; justify-content: center }
    .marco img { max-width: 100%; max-height: 100%; object-fit: contain; border: .3mm solid #b9b9c0; border-radius: 3mm }
    .indice { list-style: none; padding: 0; display: grid; gap: 0 } .indice li { border-bottom: .2mm solid #ccc; font-size: 11.5pt; line-height: 1.3 }
    .indice a { display: flex; gap: 3mm; padding: 1.1mm 0; color: #1d4fbf; text-decoration: none } .indice b { color: #1d1b20 }
    .volver { margin-top: auto; align-self: center; font-size: 10.5pt; color: #1d4fbf; text-decoration: none }
    .indice b { min-width: 7mm }
  </style>
  <section class="hoja" id="indice"><h1>Manual de tu página</h1><p>Un tema por hoja. Los círculos rojos de las imágenes tienen el número del paso. Tocá un tema para ir directo.</p>
    <ul class="indice">${hojas.map(([id], i) => `<li><a href="#tema-${i + 1}"><b>${i + 1}</b><span>${escapar(tema(id).titulo)}</span></a></li>`).join('')}<li><a href="#tema-${hojas.length + 1}"><b>${hojas.length + 1}</b><span>Si te trabás</span></a></li></ul></section>
  ${hojas.map(([id, imagen], i) => pagina(tema(id), imagen, i + 1)).join('')}
  <section class="hoja" id="tema-${hojas.length + 1}"><h2><span>${hojas.length + 1}</span>Si te trabás</h2>
    <p>En el panel, tocá el botón <b>?</b> de arriba. Escribí tu pregunta como te salga y te muestra los pasos.</p>
    <div class="marco"><img src="${ayuda}"></div>
    <p class="nota">Nada de lo que borrás se pierde: queda en la papelera, y cada cambio guarda la versión anterior. Podés probar tranquilo.</p>
    <p>Si algo no funciona, escribile a Ignacio Monllor: <a href="https://landing-monllor.web.app">landing-monllor.web.app</a></p>${VOLVER}</section></html>`;

  const hoja = await (await browser.newContext()).newPage();
  await hoja.setContent(html, { waitUntil: 'load' });
  const cortadas = await hoja.evaluate(() => [...document.querySelectorAll('.hoja')].filter((h) => h.scrollHeight > h.clientHeight + 1).map((h) => h.querySelector('h1,h2')!.textContent));
  expect(cortadas, 'hojas donde no entra el contenido').toEqual([]);
  await hoja.pdf({ path: 'public/manual.pdf', preferCSSPageSize: true, printBackground: true, tagged: true });
});
