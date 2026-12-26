// AYUDA DEL PANEL: entiende preguntas escritas como sale y no inventa.
import { expect, test } from '@playwright/test';
import { AYUDA_EN_ESPANOL } from '../src/app/admin/admin-ayuda/ayuda';
import { TEMAS } from '../src/app/admin/admin-ayuda/temas';
import { CASOS, ingresar, irA, preparar, sinDesborde } from './ayudas';

/** Preguntas como las haría un dueño, con errores y todo. */
const { responder } = AYUDA_EN_ESPANOL;

const PREGUNTAS: Record<string, string[]> = {
  'precio': ['como hago pa cambiar el presio del kilo', 'quiero aumentar todo un 10%', 'tengo que subir el medio kilo a 18 mil', 'donde pongo cuanto cuesta', 'el cuarto ahora vale 9500', 'donde se tocan los precios', 'quiero remarcar los potes', 'como edito el precio de la torta', 'aumento el kilo, donde lo pongo', 'tengo que corregir un precio que puse mal', 'bajarle el precio al bombon suizo', 'los presios estan viejos'],
  'agotado': ['me quede sin limon', 'se acabo el chocolate', 'no tengo mas tramontana', 'nos quedamos sin frutilla, como hago para que no la pidan', 'queda poco dulce de leche', 'volvi a hacer sambayon, como lo pongo de nuevo', 'hoy no hay maracuya', 'no me queda mas vainilla', 'no me alcanza para un kilo', 'se termino el pistacho', 'tengo solo medio balde de menta', 'ya tengo chocolate de nuevo'],
  'foto': ['kiero subir una foto de la tramontana', 'la imajen del chocolate esta fea', 'donde cambio las fotos', 'sacarle una foto al helado y ponerla', 'la foto del limon no es la correcta', 'puedo poner imagenes', 'cambiar la foto a la torta helada', 'quiero sacar una foto que puse', 'no se cargar imagenes'],
  'entrar': ['olvide mi contraceña', 'no recuerdo la clave para entrar', 'perdi la contraseña', 'como me logueo', 'desde donde entro para administrar', 'me olvide de la clave que puse', 'no puedo iniciar sesion'],
  'clave': ['quiero otra contrasenia', 'como cambio la contraseña por una mas facil', 'quiero cambiar mi password'],
  'whatsapp': ['cambié de celular y los pedidos van al viejo', 'tengo otro numero de wasap', 'me llegan los pedidos al celu de mi hermano', 'quiero que los mensajes vayan a otro numero', 'cambio el numero de whatsapp de la heladeria', 'no me llegan los pedidos al telefono nuevo'],
  'horarios': ['abrimos tambien los domingos', 'ahora cerramos a las 12 de la noche', 'los feriados no abrimos', 'donde dice de que hora a que hora estamos', 'los lunes esta cerrado', 'modificar horario de atencion'],
  'resumen': ['cuantos kilos vendi esta semana', 'quien entra a la pagina', 'cual es el que mas sale', 'cuantos entraron a mirar', 'quiero ver las ventas de la semana', 'que gusto piden mas', 'cuantos pedidos tuve el mes pasado', 'cuanta gente visito la pagina', 'el gusto que mas se vende'],
  'borrar': ['me borraron un gusto', 'quiero sacar el kinoto de la lista para siempre', 'quiero eliminar el de pistacho', 'borre el chocolate por error', 'quiero sacar un producto', 'elimine la vainilla sin querer', 'quiero esconder un gusto'],
  'agregar': ['como agrego un gusto de pistacho', 'quiero poner una promo de 2 kilos', 'falta el limon en la lista', 'voy a empezar a vender tortas', 'como cargo los gustos', 'quiero sumar un sabor nuevo', 'quiero meter un combo de helado con torta', 'agregar un postre', 'cargar dulce de leche con nuez'],
  'estado-pedido': ['ya le entregue a juan', 'como marco que esta listo', 'un cliente se arrepintio y cancelo', 'el pedido ya salio', 'me cancelaron un pedido', 'como se cual falta entregar', 'ponerlo como entregado', 'anular pedido'],
  'ver-pedidos': ['donde estan los pedidos', 'no veo los pedidos nuevos', 'pdidos', 'llego un pedido y no se donde mirarlo', 'a que direccion lo tengo que llevar', 'donde se ven los pedidos que entraron', 'donde esta el telefono del cliente'],
  'contestar-cliente': ['como le escribo al que pidio', 'quiero avisarle al cliente que hay demora', 'mandarle un wasap al cliente'],
  'cobrar': ['se puede pagar con mercadopago', 'aceptan tarjeta?', 'quiero poner mi alias', 'los clientes pueden pagar por la pagina?', 'quiero cobrar con qr', 'cobro con debito', 'le puedo poner mercado pago'],
  'envio': ['cuanto cobro el envio', 'quiero que cobre el delivery', 'como sumo el envio al total', 'hasta que barrio llego con la moto', 'donde pongo el precio del delivery', 'zona de reparto'],
  'volver-atras': ['puse mal un dato y quiero volver atras', 'hice un desastre como lo deshago', 'me arrepenti de lo que cambie', 'quiero dejarlo como estaba', 'me equivoque al guardar', 'como vuelvo a la version anterior'],
  'colores': ['cambiar el color rojo', 'quiero el fondo oscuro', 'que los botones sean verdes', 'ponerle una foto de fondo', 'cambiar los colores de la web', 'quiero otro fondo'],
  'datos': ['nos mudamos de local', 'agregar mi instagram', 'cambiar el nombre de la heladeria', 'cambiar la calle del local', 'tengo facebook nuevo', 'esta mal la direccion', 'poner el ig'],
  'logo': ['poner el logo', 'el iconito de arriba del navegador', 'quiero poner el dibujo de mi heladeria arriba', 'cambiar logotipo', 'cambiar favicon'],
  'portada': ['cambiar la foto del local de la entrada', 'cambiar la foto principal', 'la foto que sale grande apenas entras', 'foto principal del inicio'],
  'respaldo': ['como hago una copia de seguridad', 'bakup', 'guardar todo por las dudas', 'como bajo una copia', 'hacer backup', 'bajar los datos a la compu'],
  'mostrar-precios': ['no quiero que se vean los precios', 'prefiero que pregunten el precio, no mostrarlo', 'ocultar precios'],
  'compartir': ['ver como queda mi pagina', 'pasame el link para mandarle a los clientes', 'como la ve la gente', 'como comparto la pagina en instagram'],
  'problema': ['no me anda', 'no me deja guardar', 'quiero hablar con alguien', 'se colgo', 'me sale un cartel rojo de error', 'la pagina no carga', 'me tira error'],
  'tamanos': ['quiero vender tres cuartos', 'cuantos gustos entran en el medio kilo', 'quiero que en el cuarto entren 4 gustos', 'agregar un pote de 2 kilos', 'cambiar los pesos que vendo', 'como agrego un tamaño', 'no vendo mas cuartos', 'agregar tamaño cucurucho'],
  'idioma': ['se puede poner en ingles', 'vienen turistas y no entienden', 'quiero la pagina en portugues', 'como vuelvo al español'],
  'orden': ['que el chocolate aparezca primero', 'quiero que el dulce de leche este arriba de todo', 'ordenar los gustos', 'quiero destacar la torta'],
  'editar': ['el nombre del gusto esta mal escrito', 'cambiar los ingredientes de la tramontana', 'agregarle a la descripcion que lleva almendras', 'cambiar el nombre a un gusto'],
  'textos': ['cambiar el eslogan', 'cambiar lo que dice arriba en letras grandes', 'cambiar el texto de presentacion'],
  'lectura': ['la letra es muy chiquita', 'un cliente no puede leer la pagina', 'para que sirve el aa de arriba', 'se puede agrandar la letra'],
  'borrar-pedido': ['borrar los pedidos de prueba', 'limpiar los pedidos viejos'],
};

const AJENAS = ['quien gano el mundial', 'receta de helado casero', 'contame un chiste', 'asdfgh', 'me duele la cabeza', 'hola', ''];

test('entiende casi todas las preguntas, y nunca se queda sin ofrecer algo parecido', () => {
  const casos = Object.entries(PREGUNTAS).flatMap(([id, lista]) => lista.map((pregunta) => ({ id, pregunta, r: responder(pregunta) })));
  const bien = casos.filter((c) => c.r.tema?.id === c.id);
  const ofrecidas = casos.filter((c) => c.r.tema?.id === c.id || c.r.otros.some((o) => o.id === c.id));
  console.log(`Ayuda: ${bien.length} de ${casos.length} directas, ${ofrecidas.length} con las opciones`);
  expect(bien.length / casos.length).toBeGreaterThan(0.93);
  expect(ofrecidas.length / casos.length).toBeGreaterThan(0.97);
});

test('cada tema se encuentra por su título', () => {
  for (const tema of TEMAS) expect(responder(tema.titulo).tema?.id, tema.titulo).toBe(tema.id);
});

test('si no tiene que ver con el panel, no inventa una respuesta', () => {
  for (const pregunta of AJENAS) expect(responder(pregunta).tema, pregunta).toBeNull();
});

for (const { modulo, slug, base } of CASOS) {
  test(`${modulo} · preguntar, seguir los pasos e ir a la pantalla`, async ({ page }) => {
    const sim = await preparar(page);
    await ingresar(page, sim, slug);
    await page.getByRole('link', { name: 'Ayuda', exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`${base}/admin/ayuda$`));

    // Lo que se escribe no sale del celular: no hay ningún pedido a la red.
    const pedidos: string[] = [];
    page.on('request', (r) => pedidos.push(r.url()));
    await page.getByLabel('Tu pregunta').fill('como cambio el presio del kilo');
    await page.getByRole('button', { name: 'Preguntar' }).click();
    const respuesta = page.locator('[data-prueba="respuesta"]').last();
    await expect(respuesta).toHaveAttribute('data-tema', 'precio');
    await expect(respuesta).toContainText('“Editar”');
    expect(pedidos).toEqual([]);
    await sinDesborde(page);
    await page.screenshot({ path: `pruebas/capturas/ayuda-${slug}.png` });

    await page.getByLabel('Tu pregunta').fill('quien gano el mundial');
    await page.getByRole('button', { name: 'Preguntar' }).click();
    await expect(page.locator('[data-prueba="respuesta"]').last()).toContainText('No estoy seguro');

    await page.locator('[data-tema="precio"]').getByRole('link', { name: 'Ir a Tamaños' }).click();
    await expect(page).toHaveURL(new RegExp(`${base}/admin/tamanos$`));
    await irA(page, 'Ayuda');
    await page.getByRole('button', { name: 'Poner o cambiar la foto de un helado' }).first().click();
    await expect(page.locator('[data-tema="foto"]')).toBeVisible();
  });
}
