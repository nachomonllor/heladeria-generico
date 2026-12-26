/**
 * Genera el manual del dueño en PDF, con capturas reales del panel.
 * Los pasos salen de src/app/admin/admin-ayuda/temas.ts, igual que la Ayuda:
 * si cambia el panel o un texto, se corre de nuevo y queda al día.
 * Los datos de las capturas son inventados (Supabase simulado).
 * Hay uno por idioma: manual.pdf (español), manual-en.pdf, manual-fr.pdf y manual-pt.pdf.
 */
import { Locator, Page, expect, test } from '@playwright/test';
import { AYUDA_EN_ESPANOL, armarAyuda } from '../src/app/admin/admin-ayuda/ayuda';
import { Tema } from '../src/app/admin/admin-ayuda/temas';
import ayudaEn from '../src/app/admin/admin-ayuda/traducciones/en';
import ayudaFr from '../src/app/admin/admin-ayuda/traducciones/fr';
import ayudaPt from '../src/app/admin/admin-ayuda/traducciones/pt';
import en from '../src/app/idiomas/en';
import fr from '../src/app/idiomas/fr';
import pt from '../src/app/idiomas/pt';
import { ingresar, irA, preparar } from '../pruebas/ayudas';

/** Lo que solo aparece en el manual. */
const TEXTOS = {
  es: {
    titulo: 'Manual de tu página', intro: 'Un tema por hoja. Los círculos rojos de las imágenes tienen el número del paso. Tocá un tema para ir directo.',
    volver: 'Volver al índice', trabas: 'Si te trabás', pregunta: 'se me termino el limon',
    ayuda: 'En el panel, tocá el botón <b>?</b> de arriba. Escribí tu pregunta como te salga y te muestra los pasos.',
    calma: '${m.calma}',
    contacto: '${m.contacto}',
  },
  en: {
    titulo: 'Your page: the manual', intro: 'One topic per page. The red circles in the pictures show the step number. Tap a topic to go straight to it.',
    volver: 'Back to contents', trabas: 'If you get stuck', pregunta: 'i ran out of lemon',
    ayuda: 'In the panel, tap the <b>?</b> button at the top. Type your question in your own words and it shows you the steps.',
    calma: 'Nothing you delete is lost: it stays in the trash, and every change keeps the previous version. Feel free to try things.',
    contacto: 'If something isn’t working, write to Ignacio Monllor:',
  },
  fr: {
    titulo: 'Le manuel de votre page', intro: 'Un sujet par page. Les cercles rouges des images portent le numéro de l’étape. Touchez un sujet pour y aller directement.',
    volver: 'Retour au sommaire', trabas: 'Si vous êtes bloqué', pregunta: 'je n’ai plus de citron',
    ayuda: 'Dans le panneau, touchez le bouton <b>?</b> en haut. Posez votre question avec vos mots et les étapes s’affichent.',
    calma: 'Rien de ce que vous supprimez n’est perdu : tout reste dans la corbeille, et chaque changement garde la version précédente. Essayez sans crainte.',
    contacto: 'Si quelque chose ne marche pas, écrivez à Ignacio Monllor :',
  },
  pt: {
    titulo: 'Manual da sua página', intro: 'Um tema por folha. Os círculos vermelhos mostram o número do passo. Toque em um tema.',
    volver: 'Voltar ao índice', trabas: 'Se você travar', pregunta: 'acabou o limão',
    ayuda: 'No painel, toque no botão <b>?</b> em cima. Escreva sua pergunta do seu jeito e ele mostra os passos.',
    calma: 'Nada do que você apaga se perde: fica na lixeira, e cada mudança guarda a versão anterior. Pode testar tranquilo.',
    contacto: 'Se algo não funcionar, escreva para Ignacio Monllor:',
  },
};

const IDIOMAS = {
  es: { textos: {} as Record<string, string>, temas: AYUDA_EN_ESPANOL.temas },
  en: { textos: en.textos, temas: armarAyuda(ayudaEn).temas },
  fr: { textos: fr.textos, temas: armarAyuda(ayudaFr).temas },
  pt: { textos: pt.textos, temas: armarAyuda(ayudaPt).temas },
};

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

function pagina(t: Tema, imagen: string, numero: number, volver: string): string {
  return `<section class="hoja" id="tema-${numero}"><h2><span>${numero}</span>${escapar(t.titulo)}</h2>
    <ol>${t.pasos.map((p) => `<li>${escapar(p)}</li>`).join('')}</ol>
    ${t.nota ? `<p class="nota">${escapar(t.nota)}</p>` : ''}
    ${imagen ? `<div class="marco"><img src="${imagen}"></div>` : ''}${volver}</section>`;
}

for (const idioma of ['es', 'en', 'fr', 'pt'] as const) test(`manual en PDF (${idioma})`, async ({ page, browser }) => {
  const { textos, temas } = IDIOMAS[idioma];
  const m = TEXTOS[idioma];
  /** El texto como se ve en pantalla en este idioma. */
  const L = (es: string) => textos[es] ?? es;
  const tema = (id: string): Tema => temas.find((t) => t.id === id)!;
  const volver = `<a class="volver" href="#indice">↑ ${m.volver}</a>`;
  const sim = await preparar(page);
  const n = sim.negocio('heladeria');
  n.idioma = idioma;
  n.nombre = L('Tu Heladería (demo)').replace(/ \(.*/, '');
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
  const menu = (nombre: string) => page.locator('nav.menu').getByRole('link', { name: L(nombre), exact: true });
  const barra = page.locator('.barra');

  // Entrar
  await page.goto('/admin/ingresar');
  await quieto();
  const caja = page.locator('.ingreso__caja');
  hojas.push(['entrar', await captura(page, caja, caja, [[2, page.locator('#email')], [3, page.getByRole('button', { name: L('Entrar') })]])]);

  await ingresar(page, sim, 'heladeria');
  await quieto();

  // Pedidos
  const pedido = page.locator('.pedido').first();
  await expect(pedido).toBeVisible();
  hojas.push(['ver-pedidos', await captura(page, page.locator('.pastillas'), pedido, [[2, pedido.locator('.pedido__items')], [3, page.locator('.pastillas .chip').nth(1)]])]);
  hojas.push(['estado-pedido', await captura(page, pedido, pedido, [[2, pedido.locator('select')]])]);

  // Gustos
  await irA(page, L('Gustos'));
  const fila = page.locator('li.fila').first();
  await expect(fila).toBeVisible();
  const boton = (nombre: string) => fila.getByText(L(nombre), { exact: true });
  hojas.push(['agotado', await captura(page, barra, fila, [[1, menu('Gustos')], [2, boton('Se terminó')], [3, fila.locator('.stock__boton', { hasText: '½ kg' })], [4, boton('Hay')]])]);
  await boton('Más opciones').click();
  const borrar = await captura(page, page.locator('.pastillas').first(), fila, [[2, boton('Borrar')], [3, page.locator('.pastillas .chip').nth(1)]]);
  const foto = await captura(page, fila, fila, [[2, fila.locator('label.boton')]]);
  await page.locator('a[href$="/gustos/nuevo"]').first().click();
  await page.locator('#nombre').fill(L('Pistacho'));
  await page.locator('#categoria').fill(L('Cremas'));
  await page.locator('h1').click();
  // Se achica la descripción para que entren todos los campos en una captura.
  await page.addStyleTag({ content: '#descripcion{min-height:0!important;height:52px!important}.campo__ayuda{display:none!important}' });
  hojas.push(['agregar', await captura(page, page.locator('#nombre').locator('..'), page.locator('.foto'), [[2, page.locator('#nombre')], [4, page.locator('.foto__botones label.boton')]])]);
  hojas.push(['foto', foto], ['borrar', borrar]);

  // Tamaños
  await irA(page, L('Tamaños'));
  await page.locator('li.fila').nth(1).getByText(L('Editar'), { exact: true }).click();
  await expect(page.locator('#precio')).toBeVisible();
  hojas.push(['precio', await captura(page, page.locator('#nombre').locator('..'), page.locator('#precio').locator('..'), [[3, page.locator('#precio')]])]);
  hojas.push(['tamanos', await captura(page, page.locator('#precio').locator('..'), page.locator('#max-gustos').locator('..'), [[3, page.locator('#gramos')], [3, page.locator('#max-gustos')]])]);

  // Mi negocio (recarga para sacar los estilos de recién)
  await page.goto('/admin');
  if (await page.locator('#email').isVisible().catch(() => false)) await ingresar(page, sim, 'heladeria');
  await quieto();
  await irA(page, L('Mi negocio'));
  const bloque = (titulo: string) => page.locator('section.seccion').filter({ has: page.getByRole('heading', { name: L(titulo), exact: true }) });
  await expect(bloque('Horarios')).toBeVisible();
  hojas.push(['horarios', await captura(page, bloque('Horarios'), bloque('Horarios'), [[2, bloque('Horarios').locator('.entrada').first()]])]);
  hojas.push(['whatsapp', await captura(page, bloque('Datos y contacto'), page.locator('#whatsapp').locator('..'), [[2, page.locator('#whatsapp')]])]);
  hojas.push(['portada', await captura(page, bloque('Foto grande del inicio'), bloque('Foto grande del inicio'), [[2, bloque('Foto grande del inicio').locator('label.boton')]])]);

  // Resumen y respaldo
  await irA(page, L('Resumen'));
  await expect(page.locator('[data-prueba="numeros"]')).toBeVisible();
  hojas.push(['resumen', await captura(page, page.locator('.cabecera'), page.locator('[data-prueba="numeros"]'), [[2, page.locator('.pastillas .chip').first()], [4, page.getByRole('button', { name: L('Copiar resumen') })]])]);
  await irA(page, L('Ajustes'));
  const respaldo = bloque('Respaldo');
  hojas.push(['respaldo', await captura(page, respaldo, respaldo, [[2, page.locator('[data-prueba="descargar-respaldo"]')]])]);

  // Ayuda
  await irA(page, L('Ayuda'));
  await page.getByLabel(L('Tu pregunta')).fill(m.pregunta);
  await page.getByRole('button', { name: L('Preguntar') }).click();
  await page.waitForTimeout(200);
  const ayuda = await captura(page, page.locator('.globo'), page.locator('[data-prueba="respuesta"]'), []);

  const html = `<!doctype html><html lang="${idioma}"><meta charset="utf-8"><title>${m.titulo}</title><style>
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
    .indice a { display: flex; gap: 3mm; padding: ${idioma === 'pt' ? '.6mm' : '1mm'} 0; color: #1d4fbf; text-decoration: none } .indice b { color: #1d1b20 }
    .volver { margin-top: auto; align-self: center; font-size: 10.5pt; color: #1d4fbf; text-decoration: none }
    .indice b { min-width: 7mm }
  </style>
  <section class="hoja" id="indice"><h1>${m.titulo}</h1><p>${m.intro}</p>
    <ul class="indice">${hojas.map(([id], i) => `<li><a href="#tema-${i + 1}"><b>${i + 1}</b><span>${escapar(tema(id).titulo)}</span></a></li>`).join('')}<li><a href="#tema-${hojas.length + 1}"><b>${hojas.length + 1}</b><span>${m.trabas}</span></a></li></ul></section>
  ${hojas.map(([id, imagen], i) => pagina(tema(id), imagen, i + 1, volver)).join('')}
  <section class="hoja" id="tema-${hojas.length + 1}"><h2><span>${hojas.length + 1}</span>${m.trabas}</h2>
    <p>${m.ayuda}</p>
    <div class="marco"><img src="${ayuda}"></div>
    <p class="nota">${m.calma}</p>
    <p>${m.contacto} <a href="https://landing-monllor.web.app">landing-monllor.web.app</a></p>${volver}</section></html>`;

  const hoja = await (await browser.newContext()).newPage();
  await hoja.setContent(html, { waitUntil: 'load' });
  const cortadas = await hoja.evaluate(() => [...document.querySelectorAll('.hoja')].filter((h) => h.scrollHeight > h.clientHeight + 1).map((h) => h.querySelector('h1,h2')!.textContent));
  expect(cortadas, 'hojas donde no entra el contenido').toEqual([]);
  await hoja.pdf({ path: idioma === 'es' ? 'public/manual.pdf' : `public/manual-${idioma}.pdf`, preferCSSPageSize: true, printBackground: true, tagged: true });
});
