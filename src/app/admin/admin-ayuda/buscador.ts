import { TEMAS, Tema } from './temas';

/**
 * Entiende la pregunta SIN inteligencia artificial ni internet: corre en el
 * celular del dueño, no cuesta nada y no manda lo que escribe a ningún lado.
 *
 * 1) Limpia: minúsculas, sin acentos, sin palabras vacías ("el", "como"...).
 * 2) Lleva cada palabra a su raíz: "precios", "precio" -> "preci".
 * 3) Compara con las frases de cada tema tolerando errores de tipeo.
 * 4) Las palabras raras pesan más: "contraseña" dice más que "cambiar".
 *
 * Solo elige entre temas ya escritos: nunca inventa una respuesta.
 */

const VACIAS = new Set(
  ('a al algo alguna alguno ante aca ahi alli asi aun con como cual cuales cuando de del desde donde e el ella ellos en era es esa ese eso esta estan ' +
    'este esto estoy fue ha hacer hago haces hace hay hola la las le les lo los mas me mi mis muy ni no nos o para pero por porque puedo puede podes poder q que ' +
    'quiero quiere quisiera necesito se si sin sobre solo son soy su sus tan te tengo tiene tu tus un una unas uno unos va voy y ya yo che buenas buen dia ' +
    'todo todos toda todas otro otra otros otras hoy tambien hice quedar cada gracias favor ayudame pagina web app sistema panel seria debo tendria saber dentro parte').split(' '),
);

/** Giros que valen por una sola idea (se buscan antes de sacar las palabras vacías). */
const GIROS: [RegExp, string][] = [
  [/\b(hoy no hay|no (hay|tengo|tenemos|queda|quedan|quedo) mas|no (me )?quedan?|se (me |nos )?(acabo|acabaron|termino|terminaron)|(me|nos) (quede|quedamos) sin|sin stock)\b/g, ' agotado '],
  [/\b(me olvide|olvide|perdi la|no (me )?(acuerdo|recuerdo))\b/g, ' olvidada '],
  [/\b(mas (vendida|vendidas|vendido|vendidos|pedida|pedidas|pedido|pedidos)|(que )?mas (sale|salen|se vende|se venden|piden|se pide)|piden mas|sale mas|salen mas)\b/g, ' masvendida '],
  [/\bno (anda|funciona|carga|abre|me deja|me anda|me funciona|me carga|me abre)\b/g, ' nofunciona '],
  [/\b(volver|vuelvo|vuelva) (para )?atras\b/g, ' deshacer '],
];

/** Helados y postres: para la Ayuda son todos lo mismo ("el limón", "la tramontana"). */
const COMIDAS = new Set(
  ('helado helados gusto gustos sabor sabores producto productos postre postres torta tortas bombon bombones palito cucuruchos salsa ' +
    'chocolate chocolates limon frutilla vainilla dulce leche crema cremas americana tramontana granizado granizada menta sambayon banana split anana maracuya ' +
    'mascarpone frutos rojos coco pistacho almendras amargo durazno naranja uva kinoto kinotos super cielo cereza nuez mora frambuesa tiramisu marroc rocher').split(' '),
);

/** Palabras distintas que para el dueño quieren decir lo mismo. */
const IGUALES: Record<string, string> = {
  clave: 'contraseña', password: 'contraseña', pass: 'contraseña',
  imagen: 'foto', imagenes: 'foto', fotografia: 'foto',
  wasap: 'whatsapp', wsp: 'whatsapp', wpp: 'whatsapp', guasap: 'whatsapp', whatsap: 'whatsapp', watsap: 'whatsapp',
  eliminar: 'borrar', elimino: 'borrar',
  modificar: 'cambiar', actualizar: 'cambiar', cambio: 'cambiar', cambie: 'cambiar',
  delivery: 'envio', reparto: 'envio', mandado: 'envio',
  celu: 'celular', cel: 'celular', tel: 'telefono',
  mp: 'mercadopago', valor: 'precio', importe: 'precio', costo: 'precio',
  insta: 'instagram', ig: 'instagram', face: 'facebook',
  aumentar: 'subir', aumento: 'subir', cargar: 'agregar', sumar: 'agregar', añadir: 'agregar',
  promo: 'promocion', oferta: 'promocion', combo: 'promocion',
  link: 'enlace', url: 'enlace', backup: 'respaldo', bakup: 'respaldo', contrasenia: 'contraseña', contraceña: 'contraseña', precios: 'precio', cuesta: 'precio', presio: 'precio',
  jpg: 'foto', logotipo: 'logo', anular: 'cancelar', anulo: 'cancelar', imajen: 'foto', icono: 'favicon', iconito: 'favicon', dibujito: 'favicon', escribo: 'escribir', escribirle: 'escribir', contestar: 'escribir', responder: 'escribir',
  hablar: 'escribir', numero: 'telefono', soporte: 'nofunciona', colgo: 'nofunciona', trabo: 'nofunciona', arrepenti: 'deshacer', loguearme: 'entrar', logueo: 'entrar', login: 'entrar', verde: 'color', verdes: 'color', azul: 'color', amarillo: 'color', blanco: 'color', colores: 'color', letra: 'texto', letras: 'texto', vale: 'precio', calle: 'direccion', moto: 'envio', barrio: 'envio', vender: 'vender', escondido: 'ocultar', esconder: 'ocultar', hora: 'horario', horas: 'horario', mensajes: 'whatsapp', editar: 'cambiar',
  error: 'nofunciona', rompio: 'nofunciona', tildo: 'nofunciona', desastre: 'deshacer', deshago: 'deshacer', deshacer: 'deshacer',
  equivoque: 'deshacer', arruine: 'deshacer', agotada: 'agotado', vendi: 'vender', ventas: 'vender', vendio: 'vender', negro: 'color', oscuro: 'color', rojo: 'color',
  copia: 'respaldo', kilo: 'tamaño', kilos: 'tamaño', cuarto: 'tamaño', cuartos: 'tamaño', medio: 'tamaño', pote: 'tamaño', potes: 'tamaño', peso: 'tamaño', pesos: 'tamaño', gramos: 'tamaño', envase: 'tamaño',
};

const limpiar = (texto: string) =>
  texto
    .toLowerCase()
    .replace(/ñ/g, '~')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/~/g, 'n')
    .replace(/mercado\s+pago/g, 'mercadopago')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Raíz aproximada: saca plurales y terminaciones comunes del español. */
function raiz(palabra: string): string {
  if (palabra.length <= 4) return palabra.replace(/s$/, '');
  const sin = palabra.replace(/(aciones|acion|iendo|ando|arlos|arlas|arlo|arla|arle|arme|irme|erme|aron|ieron|amos|emos|imos|ados|adas|idos|idas|ado|ada|ido|ida|ar|er|ir)$/, '');
  const base = sin.length >= 4 ? sin : palabra;
  return base.length > 4 ? base.replace(/(es|os|as|s|a|o|e)$/, '') : base;
}

const IGUALES_LIMPIAS = new Map(Object.entries(IGUALES).map(([de, a]) => [limpiar(de), limpiar(a)]));

function palabrasDe(texto: string): string[] {
  let limpio = limpiar(texto);
  for (const [giro, idea] of GIROS) limpio = limpio.replace(giro, idea);
  const todas = limpio.split(' ').filter((p) => p && !VACIAS.has(p) && !/^\d+$/.test(p));
  return [...new Set(todas.map((p) => (COMIDAS.has(p) ? 'comida' : raiz(IGUALES_LIMPIAS.get(p) ?? p))))];
}

/** Cantidad de errores de tipeo entre dos palabras (cuenta "rpecio" como uno solo). */
function errores(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Parecido entre dos raíces: 1 iguales, 0 nada que ver. */
function parecido(a: string, b: string): number {
  if (a === b) return 1;
  const largo = Math.min(a.length, b.length);
  if (largo < 4) return 0;
  const permitidos = largo >= 7 ? 2 : 1;
  if (Math.abs(a.length - b.length) > permitidos) return 0;
  const e = errores(a, b);
  return e <= permitidos ? 1 - 0.2 * e : 0;
}

interface TemaPreparado {
  tema: Tema;
  frases: string[][];
  palabras: string[];
  titulo: string[];
}

const PREPARADOS: TemaPreparado[] = TEMAS.map((tema) => {
  const frases = [tema.titulo, ...tema.frases].map(palabrasDe).filter((f) => f.length);
  return { tema, frases, palabras: [...new Set(frases.flat())], titulo: palabrasDe(tema.titulo) };
});

const VOCABULARIO = [...new Set(PREPARADOS.flatMap((p) => p.palabras))];

/** Palabras que aparecen en cualquier pregunta: suman poco y solas no alcanzan para contestar. */
const COMUNES = new Set(['comida', ...palabrasDe('cambiar editar poner pongo cuanto cuantos cuantas quien corregir nuevo nueva local heladeria cliente mañana viejo')]);

/** Una palabra que aparece en pocos temas pesa más. */
const PESOS = new Map(
  VOCABULARIO.map((v) => [v, Math.log(1 + PREPARADOS.length / PREPARADOS.filter((p) => p.palabras.includes(v)).length) * (COMUNES.has(v) ? 0.5 : 1)]),
);
const PESO_DESCONOCIDA = 1.2;

/** Palabra del vocabulario más cercana a la que se escribió. */
function reconocer(palabra: string): { palabra: string; seguro: number } | null {
  let mejor: { palabra: string; seguro: number } | null = null;
  for (const v of VOCABULARIO) {
    const p = parecido(palabra, v);
    if (p > (mejor?.seguro ?? 0)) mejor = { palabra: v, seguro: p };
  }
  return mejor;
}

export interface Resultado {
  /** El tema que responde, o null si no se entendió la pregunta. */
  tema: Tema | null;
  /** Otros temas posibles, para ofrecer con un toque. */
  otros: Tema[];
}

export function responder(pregunta: string): Resultado {
  const escritas = palabrasDe(pregunta);
  const conocidas = escritas.map(reconocer);
  const total = conocidas.reduce((s, c) => s + (c ? PESOS.get(c.palabra)! : PESO_DESCONOCIDA), 0);
  if (!total) return { tema: null, otros: [] };

  const puntajes = PREPARADOS.map(({ tema, frases, palabras, titulo }) => {
    // Cuánto de la pregunta aparece en el tema, en cualquier frase.
    let enTema = 0;
    let enTitulo = 0;
    for (const c of conocidas) {
      if (c && palabras.includes(c.palabra)) enTema += PESOS.get(c.palabra)! * c.seguro;
      if (c && titulo.includes(c.palabra)) enTitulo += PESOS.get(c.palabra)! * c.seguro;
    }
    // Y cuánto se parece a UNA frase completa.
    let mejorFrase = 0;
    for (const frase of frases) {
      let comun = 0;
      for (const c of conocidas) if (c && frase.includes(c.palabra)) comun += PESOS.get(c.palabra)! * c.seguro;
      const pesoFrase = frase.reduce((s, p) => s + PESOS.get(p)!, 0);
      mejorFrase = Math.max(mejorFrase, (2 * comun) / (total + pesoFrase));
    }
    return { tema, puntos: 0.35 * (enTema / total) + 0.15 * (enTitulo / total) + 0.5 * mejorFrase };
  }).sort((a, b) => b.puntos - a.puntos);

  // Con palabras comunes solas ("cambiar el limón") no se contesta: se ofrecen opciones.
  const hayDato = conocidas.some((c) => c && !COMUNES.has(c.palabra));
  const mejor = puntajes[0];
  if (mejor.puntos < 0.38 || !hayDato) {
    return { tema: null, otros: puntajes.filter((p) => p.puntos >= 0.2).slice(0, 3).map((p) => p.tema) };
  }
  const otros = puntajes.slice(1).filter((p) => p.puntos >= 0.3 && p.puntos >= mejor.puntos * 0.6);
  return { tema: mejor.tema, otros: otros.slice(0, 2).map((p) => p.tema) };
}
