/** Lo que el buscador de la Ayuda necesita saber de cada idioma. Todo va en minúsculas y sin acentos (o los saca solo). */
export interface Lengua {
  /** Palabras que no dicen nada: artículos, saludos, "quiero". */
  vacias: string;
  /** Giros que valen por una sola idea (se buscan antes de sacar las palabras vacías). */
  giros: [RegExp, string][];
  /** Helados y postres: para la Ayuda son todos lo mismo ("el limón", "la tramontana"). */
  comidas: string;
  /** Palabras distintas que para el dueño quieren decir lo mismo. */
  iguales: Record<string, string>;
  /** Terminaciones de verbos, y después plurales y géneros. */
  terminaciones: RegExp;
  finales: RegExp;
  /** Aparecen en cualquier pregunta: suman poco y solas no alcanzan para contestar. */
  comunes: string;
}

export const ESPANOL: Lengua = {
  vacias:
    'a al algo alguna alguno ante aca ahi alli asi aun con como cual cuales cuando de del desde donde e el ella ellos en era es esa ese eso esta estan ' +
    'este esto estoy fue ha hacer hago haces hace hay hola la las le les lo los mas me mi mis muy ni no nos o para pero por porque puedo puede podes poder q que ' +
    'quiero quiere quisiera necesito se si sin sobre solo son soy su sus tan te tengo tiene tu tus un una unas uno unos va voy y ya yo che buenas buen dia ' +
    'todo todos toda todas otro otra otros otras hoy tambien hice quedar cada gracias favor ayudame pagina web app sistema panel seria debo tendria saber dentro parte',
  giros: [
    [/\b(hoy no hay|no (hay|tengo|tenemos|queda|quedan|quedo) mas|no (me )?quedan?|se (me |nos )?(acabo|acabaron|termino|terminaron)|(me|nos) (quede|quedamos) sin|sin stock)\b/g, ' agotado '],
    [/\b(me olvide|olvide|perdi la|no (me )?(acuerdo|recuerdo))\b/g, ' olvidada '],
    [/\b(mas (vendida|vendidas|vendido|vendidos|pedida|pedidas|pedido|pedidos)|(que )?mas (sale|salen|se vende|se venden|piden|se pide)|piden mas|sale mas|salen mas)\b/g, ' masvendida '],
    [/\bno (anda|funciona|carga|abre|me deja|me anda|me funciona|me carga|me abre)\b/g, ' nofunciona '],
    [/\b(volver|vuelvo|vuelva) (para )?atras\b/g, ' deshacer '],
  ],
  comidas:
    'helado helados gusto gustos sabor sabores producto productos postre postres torta tortas bombon bombones palito cucuruchos salsa ' +
    'chocolate chocolates limon frutilla vainilla dulce leche crema cremas americana tramontana granizado granizada menta sambayon banana split anana maracuya ' +
    'mascarpone frutos rojos coco pistacho almendras amargo durazno naranja uva kinoto kinotos super cielo cereza nuez mora frambuesa tiramisu marroc rocher',
  iguales: {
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
  },
  terminaciones: /(aciones|acion|iendo|ando|arlos|arlas|arlo|arla|arle|arme|irme|erme|aron|ieron|amos|emos|imos|ados|adas|idos|idas|ado|ada|ido|ida|ar|er|ir)$/,
  finales: /(es|os|as|s|a|o|e)$/,
  comunes: 'cambiar editar poner pongo cuanto cuantos cuantas quien corregir nuevo nueva local heladeria cliente mañana viejo',
};
