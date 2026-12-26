// IDIOMAS: el dueño elige uno y queda TODO en ese idioma, su panel y su página.
import { Page, expect, test } from '@playwright/test';
import { AYUDA_EN_ESPANOL, armarAyuda } from '../src/app/admin/admin-ayuda/ayuda';
import ayudaEn from '../src/app/admin/admin-ayuda/traducciones/en';
import ayudaFr from '../src/app/admin/admin-ayuda/traducciones/fr';
import ayudaPt from '../src/app/admin/admin-ayuda/traducciones/pt';
import en from '../src/app/idiomas/en';
import fr from '../src/app/idiomas/fr';
import { Traduccion } from '../src/app/idiomas/idioma';
import pt from '../src/app/idiomas/pt';
import { CASOS, aperturas, ingresar, preparar, sinDesborde } from './ayudas';
import { Simulador } from './simulador';
import { textosDeLaBase, textosDelCodigo } from './textos';

const LENGUAS: Record<string, { t: Traduccion; ayuda: typeof ayudaEn; preguntas: Record<string, string[]>; ajenas: string[] }> = {
  en: {
    t: en, ayuda: ayudaEn,
    preguntas: {
      agotado: ['i ran out of lemon', 'there is no more chocolate', 'running low on vanilla', 'we have strawberry again in stock'],
      precio: ['how do i change the price', 'i want to raise prices', 'chnage the prise of the kilo'],
      foto: ['how to upload a picture', 'change the photo of the lemon'],
      horarios: ['we are closed on sunday', 'change the opening hours'],
      clave: ['change my password'], entrar: ['i forgot my password'], idioma: ['how do i change the language', 'put it back in spanish'],
      tamanos: ['how many flavors fit in half a kilo', 'add a new size'], resumen: ['what flavor sells the most', 'how many people visited'],
      'volver-atras': ['i made a mistake, how do i undo it'], problema: ['the page does not work'], envio: ['how do i charge for delivery'], cobrar: ['can they pay by card'],
    },
    ajenas: ['who won the match yesterday', 'tell me a joke'],
  },
  fr: {
    t: fr, ayuda: ayudaFr,
    preguntas: {
      agotado: ['je n’ai plus de citron', 'il n’y a plus de chocolat', 'le parfum vanille est épuisé'],
      precio: ['comment changer le prix', 'je veux augmenter les prix'],
      foto: ['comment mettre une photo', 'changer la photo du citron'],
      horarios: ['nous sommes fermés le dimanche', 'changer les horaires'],
      clave: ['changer mon mot de passe'], entrar: ['j’ai oublié mon mot de passe'], idioma: ['comment changer la langue', 'remettre en espagnol'],
      tamanos: ['ajouter une nouvelle taille', 'combien de parfums dans un demi-kilo'], resumen: ['quel est le parfum le plus vendu'],
      'volver-atras': ['je me suis trompé'], problema: ['la page ne marche pas'], envio: ['combien coûte la livraison'], cobrar: ['payer par carte'],
    },
    ajenas: ['qui a gagné le match hier', 'raconte une blague'],
  },
  pt: {
    t: pt, ayuda: ayudaPt,
    preguntas: {
      agotado: ['acabou o limão', 'não tem mais chocolate', 'resta pouco de baunilha'],
      precio: ['como mudo o preço', 'quero aumentar os preços'],
      foto: ['como coloco uma foto', 'trocar a foto do limão'],
      horarios: ['fechamos no domingo', 'mudar os horários'],
      clave: ['mudar minha senha'], entrar: ['esqueci minha senha'], idioma: ['como mudo o idioma', 'voltar para espanhol'],
      tamanos: ['quantos sabores cabem no meio quilo', 'adicionar um tamanho novo'], resumen: ['qual o sabor que mais vende'],
      'volver-atras': ['errei, como desfaço'], problema: ['a página não funciona'], envio: ['como cobro a entrega'], cobrar: ['podem pagar com cartão'],
    },
    ajenas: ['quem ganhou o jogo ontem', 'conte uma piada'],
  },
};

const huecos = (texto: string) => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();

for (const [idioma, { t, ayuda, preguntas, ajenas }] of Object.entries(LENGUAS)) {
  test(`${idioma}: no falta ningún texto y los datos van en su lugar`, () => {
    const faltan = [...textosDelCodigo(), ...textosDeLaBase()].filter((texto) => !t.textos[texto]);
    expect(faltan).toEqual([]);
    for (const [es, otro] of Object.entries(t.textos)) expect(huecos(otro), es).toBe(huecos(es));
  });

  test(`${idioma}: la Ayuda tiene todos los temas, nombra los botones como se ven y entiende preguntas`, () => {
    const { temas, responder } = armarAyuda(ayuda);
    const botones = new Set([...Object.values(t.textos).map((x) => x.replace('+ ', '').toLowerCase()), 'whatsapp', 'aa', 'up to ½ kg', 'jusqu’à ½ kg', 'até ½ kg']);
    const mal: string[] = [];
    for (const original of AYUDA_EN_ESPANOL.temas) {
      const tema = (ayuda.temas as Record<string, { pasos: string[]; nota?: string }>)[original.id];
      expect(tema, original.id).toBeTruthy();
      expect(tema.pasos.length, original.id).toBe(original.pasos.length);
      expect(!!tema.nota, original.id).toBe(!!original.nota);
      for (const linea of [...tema.pasos, tema.nota ?? '']) {
        for (const m of linea.matchAll(/“([^”]+)”|«\s([^»]+)\s»/g)) if (!botones.has((m[1] ?? m[2]).replace('+ ', '').toLowerCase())) mal.push(`${original.id}: ${m[0]}`);
      }
    }
    expect(mal).toEqual([]);
    const fallas: string[] = [];
    for (const tema of temas) if (responder(tema.titulo).tema?.id !== tema.id) fallas.push(`título: ${tema.titulo} -> ${responder(tema.titulo).tema?.id}`);
    for (const [id, lista] of Object.entries(preguntas)) for (const p of lista) if (responder(p).tema?.id !== id) fallas.push(`${p} -> ${responder(p).tema?.id}`);
    for (const p of ajenas) if (responder(p).tema) fallas.push(`ajena: ${p} -> ${responder(p).tema!.id}`);
    expect(fallas).toEqual([]);
  });
}

/** Entra al panel sin depender del idioma de los botones. */
async function ingresarEn(page: Page, sim: Simulador): Promise<void> {
  const dueno = sim.crearUsuario('dueno@ejemplo.test', 'heladeria');
  await page.goto('/admin/ingresar');
  await page.locator('#email').fill(dueno.email);
  await page.locator('#clave').fill(dueno.clave);
  await page.locator('button[type="submit"]').click();
  await expect(page.locator('.barra__titulo')).toBeVisible();
}

/** Textos en español que quedaron a la vista: los que tienen traducción distinta y están tal cual. */
async function enEspanol(page: Page, t: Traduccion): Promise<string[]> {
  const claves = Object.entries(t.textos).filter(([es, otro]) => es !== otro && !Object.values(t.textos).includes(es)).map(([es]) => es);
  // El portugués comparte palabras con el español: ahí se buscan solo las que no.
  const palabras = t === pt ? 'el|los|las|del|más|cuando|tocá|elegí|podés|tenés|gustos|todavía|ningún|tamaño|hacer|días|contraseña' : 'el|los|las|una|del|para|más|está|cuando|tocá|elegí|podés|tenés|página|gustos|todavía|ningún|tamaño|hacer|guardar|días';
  return page.evaluate(({ claves, palabras }) => {
    const conocidas = new Set(claves);
    const sueltas = new RegExp(`(?:^|[^\\p{L}-])(${palabras})(?=$|[^\\p{L}])`, 'iu');
    const mal: string[] = [];
    const ver = (texto: string | null | undefined) => {
      const limpio = (texto ?? '').replace(/\s+/g, ' ').trim();
      if (limpio && (conocidas.has(limpio) || sueltas.test(limpio))) mal.push(limpio);
    };
    const nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (nodos.nextNode()) if (!nodos.currentNode.parentElement?.closest('script, style')) ver(nodos.currentNode.textContent);
    for (const e of document.querySelectorAll('[aria-label], [placeholder], [alt], [title]')) for (const a of ['aria-label', 'placeholder', 'alt', 'title']) ver(e.getAttribute(a));
    ver(document.title);
    return [...new Set(mal)];
  }, { claves, palabras });
}

for (const { modulo, slug, base } of CASOS) {
  test(`${modulo} · el dueño toca un idioma y cambia todo, al instante y para los clientes`, async ({ page }) => {
    const sim = await preparar(page);
    await ingresar(page, sim, slug);
    await page.locator('nav.menu').getByRole('link', { name: 'Idioma' }).click();
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('h1')).toHaveText('Language');
    await expect(page.locator('.cartel')).toContainText('now in English');
    await expect(page.locator('nav.menu')).toContainText('Flavors');
    expect(sim.negocio(slug).idioma).toBe('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    // Los datos no se tocan: en la base siguen como los escribió.
    expect(sim.gusto('Limón', slug)).toBeTruthy();

    await page.goto(`${base}/catalogo`);
    await expect(page.locator('.gusto', { hasText: 'Lemon' })).toBeVisible();
    // Y se puede volver.
    await page.goto(`${base}/admin/idioma`);
    await page.getByRole('button', { name: 'Español' }).click();
    await expect(page.locator('h1')).toHaveText('Idioma');
    expect(sim.negocio(slug).idioma).toBe('es');
  });
}

for (const [idioma, { t }] of Object.entries(LENGUAS)) {
  test(`${idioma}: no queda nada en español, ni en la página ni en el panel`, async ({ page }) => {
    test.setTimeout(90_000);
    const sim = await preparar(page);
    const n = sim.negocio('heladeria');
    Object.assign(n, { idioma, textos: {}, telefono: '11 5555-0000', whatsapp: '5491155550000', horarios: [{ dias: 'Lunes a jueves', horas: '13:00 a 00:00' }, { dias: 'Viernes y sábados', horas: '9 a 13 y 16 a 20 h' }, { dias: 'Domingos y feriados', horas: 'Cerrado' }] });
    n.preguntas = [{ pregunta: '¿Hacen envíos?', respuesta: 'Efectivo o transferencia al retirar o al recibir el pedido.' }];
    sim.gusto('Limón').alcanza_gramos = 0;
    sim.gusto('Chocolate').alcanza_gramos = 500;
    sim.itemsDe('heladeria')[4].categoria = 'Extras';
    for (const i of sim.itemsDe('heladeria')) if (i.descripcion) i.descripcion = 'El clásico, bien cremoso.';
    const mal: Record<string, string[]> = {};
    const revisar = async (donde: string) => {
      const lista = await enEspanol(page, t);
      if (lista.length) mal[donde] = lista;
      await sinDesborde(page);
    };

    for (const ruta of ['/', '/catalogo', '/contacto']) {
      await page.goto(ruta);
      await expect(page.locator('h1')).toBeVisible();
      await revisar(ruta);
    }
    await expect(page.locator('body')).toContainText(t.textos['¿Hacen envíos?']);
    await expect(page.locator('body')).toContainText({ en: 'Monday to Thursday', fr: 'Lundi à jeudi', pt: 'Segunda a quinta' }[idioma]!);

    // Un pedido entero, con sus avisos.
    await page.goto('/catalogo');
    await page.locator('.tamano').nth(1).click();
    await page.locator('.gusto:not([disabled])').first().click();
    await revisar('armando');
    await page.locator('.armado button').click();
    await revisar('agregado');
    await page.screenshot({ path: `pruebas/capturas/idioma-${idioma}.png`, fullPage: true });
    await page.locator('a.barra-pedido').click();
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('[data-prueba="faltantes"]')).toBeVisible();
    await page.locator('input[value="envio"]').check({ force: true });
    await revisar('/pedir');
    await page.locator('#direccion').fill('Mitre 100');
    await page.locator('#nombre').fill('Ana');
    await page.locator('#telefono').fill('11 2345-6789');
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('[data-prueba="confirmacion"]')).toBeVisible();
    await revisar('confirmación');
    const mensaje = decodeURIComponent((await aperturas(page))[0]);
    expect(mensaje).toContain(t.textos['¡Hola! Quiero hacer este pedido:']);
    expect(mensaje).toContain(`${t.textos['Medio kilo']}: ${t.textos['Dulce de leche']}`);
    expect(mensaje).not.toMatch(/Teléfono:|Entrega: envío|Total estimado: .*\n.*Día:|Medio kilo/);
    // En la base queda en español: las estadísticas no se parten si después cambia de idioma.
    expect(sim.pedidos[0].items[0]).toMatchObject({ nombre: 'Medio kilo', gustos: ['Dulce de leche'] });

    // El panel, pantalla por pantalla.
    await page.goto('/admin/ingresar');
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('h1')).toContainText(t.textos['Tu Heladería (demo)'].split(' (')[0]);
    await revisar('ingresar');
    await ingresarEn(page, sim);
    for (const ruta of ['', '/gustos', '/tamanos', '/items', '/gustos/nuevo', '/tamanos/nuevo', '/items/nuevo', '/negocio', '/apariencia', '/resumen', '/ajustes', '/idioma', '/ayuda']) {
      await page.goto(`/admin${ruta}`);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('.cargando')).toHaveCount(0);
      if (ruta === '/ayuda') await expect(page.locator('.temas')).toContainText(t === en ? 'Undo a change' : t === fr ? 'Annuler un changement' : 'Desfazer uma mudança');
      await revisar(`/admin${ruta}`);
    }
    // Una ficha con versión anterior y un gusto con aviso.
    await page.goto(`/admin/gustos/${sim.gusto('Limón').id}`);
    await expect(page.locator('[data-prueba="nombre-traducido"]')).toContainText(t.textos['Limón']);
    await page.locator('#categoria').fill('Extras');
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('.cartel')).toBeVisible();
    await revisar('ficha');
    await page.goto('/admin/gustos');
    await page.locator('.stock__boton').nth(1).click();
    await expect(page.locator('.cartel')).toBeVisible();
    await revisar('stock');
    await page.goto('/admin/ajustes');
    await page.locator('[data-prueba="vaciar-items"]').click();
    await expect(page.locator('[data-prueba="confirmar"]')).toContainText(t.textos['BORRAR']);
    await page.locator('[data-prueba="confirmar"] input').fill(t.textos['BORRAR']);
    await expect(page.locator('[data-prueba="confirmar-si"]')).toBeEnabled();
    await revisar('vaciar');
    await page.goto('/admin/resumen');
    await page.locator('.cabecera button').click();
    await expect(page.locator('.cartel')).toBeVisible();
    await revisar('resumen copiado');
    if (Object.keys(mal).length) console.log(idioma, JSON.stringify(mal));
    expect(mal).toEqual({});
  });
}

test('lo que el dueño escribió a su manera queda igual, y se lo muestra para que lo cambie', async ({ page }) => {
  const sim = await preparar(page);
  sim.gusto('Vainilla').nombre = 'Locura de la abuela';
  sim.gusto('Limón').descripcion = 'Receta de la tía';
  sim.negocio('heladeria').idioma = 'fr';
  await ingresarEn(page, sim);
  await page.goto('/admin/idioma');
  // Este nombre sí se traduce; lo que falta es la descripción, y es lo que se muestra.
  const lista = page.locator('[data-prueba="sin-traducir"]');
  await expect(lista.locator('li', { hasText: 'Citron' })).toContainText('Receta de la tía');
  await expect(lista).toContainText('Locura de la abuela');
  await lista.getByRole('link', { name: 'Locura de la abuela' }).click();
  await expect(page.locator('#nombre')).toHaveValue('Locura de la abuela');
  await expect(page.locator('[data-prueba="nombre-traducido"]')).toHaveCount(0);
});

test('si el idioma no se puede guardar, avisa y vuelve al de antes', async ({ page }) => {
  const sim = await preparar(page);
  await ingresar(page, sim, 'heladeria');
  await page.locator('nav.menu').getByRole('link', { name: 'Idioma' }).click();
  await page.route('**/rest/v1/negocios**', (r) => (r.request().method() === 'PATCH' ? r.abort() : r.fallback()));
  await page.getByRole('button', { name: 'Português' }).click();
  await expect(page.locator('.cartel--error')).toBeVisible();
  await expect(page.locator('h1')).toHaveText('Idioma');
  await expect(page.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'true');
  expect(sim.negocio('heladeria').idioma).toBe('es');
});
