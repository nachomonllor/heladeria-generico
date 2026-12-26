/**
 * TODO lo que sabe la Ayuda. De acá salen las respuestas del panel y también
 * el manual en PDF (manual/generar.prueba.ts): se corrige en un solo lugar.
 *
 * Para enseñarle algo nuevo alcanza con sumar un tema, o una frase a un tema:
 * no hace falta escribir todas las variantes, el buscador tolera errores de
 * tipeo, acentos, plurales y el orden de las palabras.
 */
export interface Tema {
  id: string;
  titulo: string;
  pasos: string[];
  nota?: string;
  /** Pantalla del panel adonde lleva el botón "Ir ahí". */
  ir?: { ruta: string; nombre: string };
  /** Formas en que un dueño podría preguntarlo. No se muestran. */
  frases: string[];
}

const PEDIDOS = { ruta: 'admin', nombre: 'Pedidos' };
const GUSTOS = { ruta: 'admin/gustos', nombre: 'Gustos' };
const TAMANOS = { ruta: 'admin/tamanos', nombre: 'Tamaños' };
const NEGOCIO = { ruta: 'admin/negocio', nombre: 'Mi negocio' };
const APARIENCIA = { ruta: 'admin/apariencia', nombre: 'Apariencia' };
const IDIOMA = { ruta: 'admin/idioma', nombre: 'Idioma' };
const RESUMEN = { ruta: 'admin/resumen', nombre: 'Resumen' };
const AJUSTES = { ruta: 'admin/ajustes', nombre: 'Ajustes' };

export const TEMAS: Tema[] = [
  // ----- Pedidos -----
  {
    id: 'ver-pedidos',
    titulo: 'Ver los pedidos',
    pasos: [
      'Tocá “Pedidos” en el menú de arriba.',
      'Los pedidos están uno abajo del otro. En cada uno ves qué pidieron, el total, si retiran o es envío, y el teléfono.',
      'Con los botones de arriba (Pendiente, En preparación, Listo…) ves solo los de ese estado.',
    ],
    nota: 'El pedido queda guardado acá aunque el cliente no llegue a mandar el WhatsApp.',
    ir: PEDIDOS,
    frases: ['donde veo los pedidos', 'que me pidieron', 'como se si entro un pedido', 'lista de pedidos nuevos', 'pedidos de hoy', 'no me llego el whatsapp del pedido', 'ver direccion del cliente', 'a que direccion lo llevo', 'llego un pedido', 'telefono del cliente que pidio'],
  },
  {
    id: 'estado-pedido',
    titulo: 'Marcar un pedido como listo o entregado',
    pasos: ['Tocá “Pedidos”.', 'Buscá el pedido y tocá la lista que dice “Pendiente”.', 'Elegí “En preparación”, “Listo”, “Entregado” o “Cancelado”. Se guarda solo.'],
    ir: PEDIDOS,
    frases: ['cambiar estado del pedido', 'marcar entregado', 'marcar que esta listo', 'ya entregue el pedido', 'cancelar un pedido', 'me cancelaron', 'el pedido ya salio', 'falta entregar', 'el cliente cancelo', 'pedido pendiente a listo', 'poner en preparacion'],
  },
  {
    id: 'contestar-cliente',
    titulo: 'Escribirle al cliente que hizo un pedido',
    pasos: ['Tocá “Pedidos”.', 'En el pedido, tocá el botón verde “WhatsApp”. Se abre el chat con ese cliente.'],
    ir: PEDIDOS,
    frases: ['contestar al cliente', 'hablar con el cliente', 'mandar mensaje al cliente', 'escribirle al que pidio', 'responder un pedido', 'confirmar el pedido al cliente'],
  },
  {
    id: 'borrar-pedido',
    titulo: 'Borrar un pedido, o recuperar uno borrado',
    pasos: ['Tocá “Pedidos”.', 'En el pedido, tocá “Borrar”. Se va a la papelera, no se pierde.', 'Para recuperarlo, tocá “Papelera” arriba (deslizá los botones con el dedo) y después “Restaurar”.'],
    ir: PEDIDOS,
    frases: ['borrar un pedido', 'eliminar pedido de prueba', 'borre un pedido sin querer', 'recuperar un pedido', 'desaparecio un pedido', 'sacar pedidos viejos'],
  },

  // ----- Gustos -----
  {
    id: 'agotado',
    titulo: 'Avisar que se terminó un gusto, o que queda poco',
    pasos: [
      'Tocá “Gustos”.',
      'Buscá el gusto y tocá “Se terminó”. Al instante deja de poder pedirse.',
      'Si queda poco, tocá hasta qué tamaño alcanza: “Hasta ½ kg”, por ejemplo. En los potes más grandes no se va a poder elegir.',
      'Cuando vuelvas a tener, tocá “Hay”.',
    ],
    nota: 'La página no descuenta sola lo que vendés en el mostrador: el que avisa sos vos, con un toque.',
    ir: GUSTOS,
    frases: ['se me termino el chocolate', 'no hay mas limon', 'no tengo mas', 'me quede sin', 'sin stock', 'queda poco de un gusto', 'no llega a un kilo', 'alcanza para medio kilo', 'queda medio balde', 'agotado', 'que no la pidan', 'que no se pueda pedir', 'volvio a haber', 'ya hay de nuevo', 'reponer un gusto', 'cuanto queda de cada gusto', 'poco stock'],
  },
  {
    id: 'agregar',
    titulo: 'Agregar un gusto nuevo o un postre',
    pasos: [
      'Para un gusto, tocá “Gustos” y después “+ Agregar gusto”. Para un postre o una torta, “Otros productos”.',
      'Escribí el nombre. En “Categoría” poné dónde va: Cremas, Chocolates, Frutales al agua.',
      'Si es un postre, poné también el precio. Los gustos no llevan: el precio lo tiene el tamaño.',
      'Si tenés una foto, tocá “Elegir foto”.',
      'Tocá “Guardar”.',
    ],
    ir: GUSTOS,
    frases: ['agregar gusto', 'nuevo sabor', 'cargar un gusto nuevo', 'empezar a vender algo', 'vender otra cosa', 'cargar un producto nuevo', 'sumar un postre', 'crear gusto', 'poner una torta', 'cargar promo', 'hacer una promocion', 'poner un combo', 'falta un gusto'],
  },
  {
    id: 'foto',
    titulo: 'Poner o cambiar la foto de un helado',
    pasos: ['Tocá “Gustos”, “Tamaños” u “Otros productos”.', 'Buscalo y tocá “Agregar foto” (en los gustos, primero “Más opciones”). Si ya tiene una, el botón dice “Cambiar foto”.', 'Elegí la foto de tu celular. Se guarda sola y ya se ve en tu página.'],
    nota: 'Salen mejor las fotos con luz de día y el helado bien de cerca.',
    ir: GUSTOS,
    frases: ['subir foto', 'cambiar foto del gusto', 'poner imagen a un gusto', 'agregar imagen', 'cargar fotos', 'sacar la foto', 'la foto salio mal', 'foto del pote', 'fotografia del helado'],
  },
  {
    id: 'borrar',
    titulo: 'Borrar un gusto, o recuperar uno borrado',
    pasos: ['Tocá “Gustos”. Para un tamaño o un postre, su sección.', 'Buscalo, tocá “Más opciones” y después “Borrar”. Se va a la papelera, no se pierde.', 'Para recuperarlo, tocá “Papelera” arriba y después “Restaurar”.'],
    nota: 'Si solo se terminó por hoy, conviene “Se terminó”. Si no lo hacés más por ahora, “Ocultar”.',
    ir: GUSTOS,
    frases: ['borrar un gusto', 'eliminar producto', 'sacar un gusto de la lista', 'quitar un sabor', 'borre algo sin querer', 'recuperar un gusto borrado', 'restaurar gusto', 'papelera', 'desaparecio un gusto', 'ocultar un gusto', 'esconder un gusto', 'no lo hacemos mas', 'para siempre'],
  },
  {
    id: 'editar',
    titulo: 'Corregir el nombre o la descripción de un gusto',
    pasos: ['Tocá “Gustos”. Para un postre, “Otros productos”.', 'Buscalo, tocá “Más opciones” y después “Editar”.', 'Corregí el nombre, la descripción o la categoría.', 'Tocá “Guardar”.'],
    ir: GUSTOS,
    frases: ['cambiar nombre de un gusto', 'cambiar los ingredientes', 'agregar algo a la descripcion', 'agregar un ingrediente', 'corregir la descripcion', 'esta mal escrito', 'editar un gusto', 'modificar producto', 'cambiar de categoria'],
  },
  {
    id: 'orden',
    titulo: 'Elegir qué se ve primero',
    pasos: ['Tocá “Gustos”, “Tamaños” u “Otros productos”.', 'Con las flechas ▲ y ▼ subís o bajás cada uno en la lista.', 'En tamaños y otros productos, “Destacar” lo muestra en el inicio de tu página. Entran hasta seis.'],
    ir: GUSTOS,
    frases: ['cambiar el orden', 'ordenar los gustos', 'poner primero', 'destacar un postre', 'que aparezca en el inicio', 'mover arriba', 'destacados', 'el mas vendido adelante'],
  },

  // ----- Tamaños -----
  {
    id: 'precio',
    titulo: 'Cambiar un precio',
    pasos: ['Para el cuarto, el medio o el kilo, tocá “Tamaños”. Para un postre, “Otros productos”.', 'Buscalo y tocá “Editar”.', 'Escribí el precio nuevo, solo el número: 16000.', 'Tocá “Guardar”. El cambio ya se ve en tu página.'],
    nota: 'El precio es del tamaño, no del gusto: lo cambiás una vez y vale para todos.',
    ir: TAMANOS,
    frases: ['cambiar precio', 'aumentar los precios', 'subir el precio del kilo', 'aumentar el kilo', 'actualizar precios', 'modificar valor', 'bajar el precio', 'cuanto cuesta', 'donde pongo cuanto cuesta', 'aumentar todo', 'subir un poco', 'remarcar', 'esta mal el precio', 'poner precio nuevo'],
  },
  {
    id: 'tamanos',
    titulo: 'Cambiar los tamaños y cuántos gustos entran',
    pasos: [
      'Tocá “Tamaños”.',
      'Tocá “Editar” en el que quieras cambiar, o “+ Agregar tamaño” para uno nuevo.',
      'Poné el peso en gramos (medio kilo es 500) y cuántos gustos entran.',
      'Tocá “Guardar”. Vale para todos los gustos.',
    ],
    ir: TAMANOS,
    frases: ['agregar un tamaño', 'vender tres cuartos', 'cuantos gustos entran', 'cantidad de gustos por pote', 'cambiar el peso', 'maximo de gustos', 'agregar pote de dos kilos', 'sacar el cuarto', 'que entren mas gustos', 'nuevo tamaño', 'pesos que vendo', 'cucurucho de un gusto', 'hasta cuantos gustos'],
  },

  // ----- Mi negocio -----
  {
    id: 'horarios',
    titulo: 'Cambiar los horarios',
    pasos: ['Tocá “Mi negocio” y bajá hasta “Horarios”.', 'Corregí los días y las horas. Con “+ Agregar horario” sumás otra fila.', 'Tocá “Guardar cambios”.'],
    nota: 'Los horarios son informativos: la página recibe pedidos igual, aunque estés cerrado.',
    ir: NEGOCIO,
    frases: ['cambiar horario', 'a que hora abro', 'cerramos los lunes', 'feriado cerrado', 'estoy de vacaciones', 'dias que abrimos', 'no quiero recibir pedidos cerrado', 'cierro mas temprano'],
  },
  {
    id: 'whatsapp',
    titulo: 'Cambiar el WhatsApp donde llegan los pedidos',
    pasos: ['Tocá “Mi negocio”.', 'En “WhatsApp donde llegan los pedidos” escribí el número todo junto: 54 9, código de área y número. Por ejemplo: 5491122334455.', 'Tocá “Guardar cambios”.', 'Hacé un pedido de prueba para ver que te llegue.'],
    ir: NEGOCIO,
    frases: ['cambiar whatsapp', 'tengo otro whatsapp', 'cambie el numero de celular', 'cambie de celular', 'los pedidos van al celular viejo', 'numero nuevo', 'los pedidos llegan a otro telefono', 'cambiar el telefono del local', 'poner otro celular', 'wasap'],
  },
  {
    id: 'datos',
    titulo: 'Cambiar el nombre, la dirección o las redes',
    pasos: ['Tocá “Mi negocio”.', 'En “Datos y contacto” corregí el nombre, la dirección, la localidad, el Instagram o el Facebook.', 'Tocá “Guardar cambios”.'],
    ir: NEGOCIO,
    frases: ['cambiar la direccion', 'nos mudamos', 'poner instagram', 'agregar facebook', 'cambiar nombre del local', 'nombre de la heladeria', 'mapa mal ubicado', 'google maps', 'redes sociales', 'donde estamos'],
  },
  {
    id: 'portada',
    titulo: 'Cambiar la foto grande del inicio',
    pasos: ['Tocá “Mi negocio” y bajá hasta “Foto grande del inicio”.', 'Tocá “Agregar foto” o “Cambiar foto” y elegí una.', 'Tocá “Guardar cambios”.'],
    ir: NEGOCIO,
    frases: ['foto grande del inicio', 'foto del local', 'foto de portada', 'imagen principal', 'foto del frente', 'cambiar la foto de entrada', 'foto de la pagina principal'],
  },
  {
    id: 'logo',
    titulo: 'Poner tu logo y el ícono de la pestaña',
    pasos: ['Tocá “Mi negocio” y bajá hasta “Logo”.', 'Tocá “Subir una imagen” y elegí tu logo.', 'Más abajo, en “Ícono de la pestaña”, podés elegir otro dibujito para el navegador.', 'Tocá “Guardar cambios”.'],
    ir: NEGOCIO,
    frases: ['cambiar logo', 'poner mi logo', 'dibujo de mi heladeria arriba', 'favicon', 'icono de la pestaña', 'dibujito del navegador', 'marca de mi negocio'],
  },
  {
    id: 'textos',
    titulo: 'Cambiar los textos de la página',
    pasos: ['Tocá “Mi negocio” y bajá hasta “Textos de mi página”.', 'Escribí la frase principal, la presentación o el texto que quieras cambiar.', 'Tocá “Guardar cambios”.'],
    nota: 'Si dejás un texto vacío, se usa el sugerido que se ve en gris.',
    ir: NEGOCIO,
    frases: ['cambiar los textos', 'cambiar la frase principal', 'eslogan', 'lo que dice en letras grandes', 'presentacion del negocio', 'titulo de la pagina', 'escribir quienes somos', 'texto de bienvenida', 'preguntas frecuentes'],
  },
  {
    id: 'mostrar-precios',
    titulo: 'Mostrar u ocultar todos los precios',
    pasos: ['Tocá “Mi negocio” y bajá hasta “Precios”.', 'Prendé o apagá “Mostrar los precios en mi página”. Ahí también se elige la moneda.', 'Tocá “Guardar cambios”.'],
    ir: NEGOCIO,
    frases: ['ocultar los precios', 'no mostrar precios', 'que no se vean los precios', 'sacar todos los precios', 'cambiar la moneda', 'precios en dolares'],
  },

  // ----- Apariencia, resumen y ajustes -----
  {
    id: 'idioma',
    titulo: 'Cambiar el idioma de tu página',
    pasos: ['Tocá “Idioma”.', 'Tocá el que quieras. Cambia al instante, en tu panel y en la página que ven tus clientes.', 'Abajo vas a ver lo que quedó como lo escribiste, por si lo querés cambiar.'],
    ir: IDIOMA,
    frases: ['cambiar el idioma', 'poner la pagina en ingles', 'ingles', 'frances', 'portugues', 'traducir la pagina', 'clientes extranjeros', 'turistas', 'volver al español', 'otro idioma'],
  },
  {
    id: 'colores',
    titulo: 'Cambiar los colores o el fondo',
    pasos: ['Tocá “Apariencia”.', 'Elegí un color de fondo, o una imagen. Más abajo está el color de los botones.', 'Mirá cómo queda en la vista previa.', 'Tocá “Guardar apariencia”.'],
    ir: APARIENCIA,
    frases: ['cambiar color', 'color de fondo', 'cambiar el fondo', 'imagen de fondo', 'color de los botones', 'poner la pagina negra', 'no me gustan los colores', 'cambiar diseño', 'no se leen las letras'],
  },
  {
    id: 'resumen',
    titulo: 'Ver cuánto se vende y cuánta gente entra',
    pasos: ['Tocá “Resumen”.', 'Arriba elegí 7, 15 o 30 días.', 'Ves las visitas, los pedidos y lo más pedido.', 'Con “Copiar resumen” lo podés pegar en un WhatsApp.'],
    nota: 'Cuenta los pedidos hechos por la página, no los que te hacen por teléfono o en el local.',
    ir: RESUMEN,
    frases: ['estadisticas', 'cuanto vendi', 'cuantas visitas tengo', 'que es lo mas pedido', 'gusto mas vendido', 'cuanta gente entra a la pagina', 'quien entra', 'cual es la que mas sale', 'cuantas vendi', 'ventas del mes', 'cuantos pedidos tuve', 'ganancias', 'cuanta plata hice'],
  },
  {
    id: 'respaldo',
    titulo: 'Guardar una copia de todo',
    pasos: ['Tocá “Ajustes” y bajá hasta “Respaldo”.', 'Tocá “Descargar un respaldo”. Se baja un archivo con los datos, el menú y los pedidos.', 'Guardalo, o mandátelo por mail. Una vez por semana está bien.'],
    nota: 'Ese archivo tiene nombres y teléfonos de tus clientes: no lo compartas.',
    ir: AJUSTES,
    frases: ['hacer un respaldo', 'copia de seguridad', 'backup', 'bajar los datos', 'guardar una copia', 'no perder los datos', 'descargar todo', 'restaurar una copia'],
  },
  {
    id: 'clave',
    titulo: 'Cambiar la contraseña',
    pasos: ['Tocá “Ajustes”.', 'En “Cambiar la contraseña” escribí la nueva dos veces.', 'Tocá “Cambiar contraseña”.'],
    ir: AJUSTES,
    frases: ['cambiar contraseña', 'cambiar clave', 'nueva contraseña', 'me vieron la clave', 'seguridad de la cuenta', 'password', 'se fue un empleado que sabia la clave'],
  },
  {
    id: 'entrar',
    titulo: 'Entrar al panel',
    pasos: ['Entrá a la dirección de tu página y agregale /admin al final. También podés tocar “Ingreso del dueño”, abajo de todo en tu página.', 'Escribí tu email y tu contraseña.', 'Tocá “Entrar”.'],
    nota: 'Si te olvidaste la contraseña, escribile a quien te hizo la página: te ayuda a poner una nueva.',
    frases: ['como entro al panel', 'iniciar sesion', 'ingresar', 'me olvide la contraseña', 'no me acuerdo la clave', 'no puedo entrar', 'entrar desde otro celular', 'entrar desde la computadora'],
  },
  {
    id: 'volver-atras',
    titulo: 'Deshacer un cambio',
    pasos: [
      'Si cambiaste un gusto, un tamaño o un postre: tocá “Editar” ahí mismo y bajá hasta “Versiones anteriores”.',
      'Si cambiaste datos, textos o colores: “Mi negocio” y bajá hasta “Versiones anteriores”.',
      'Buscá cómo estaba antes y tocá “Usar esta versión”.',
    ],
    ir: GUSTOS,
    frases: ['deshacer un cambio', 'volver atras', 'me equivoque', 'como estaba antes', 'version anterior', 'arruine algo', 'cambie algo sin querer', 'recuperar el precio anterior'],
  },
  {
    id: 'compartir',
    titulo: 'Ver y compartir tu página',
    pasos: ['Tocá “Ver mi página”, arriba a la derecha.', 'Copiá la dirección que aparece arriba en el navegador.', 'Pegala en tu Instagram, en el estado de WhatsApp o en la ficha de Google.'],
    frases: ['ver mi pagina', 'como queda mi pagina', 'compartir el link', 'cual es la direccion de mi pagina', 'poner el link en instagram', 'pasar la pagina a los clientes', 'como la ven los clientes', 'como la ve la gente', 'enlace'],
  },

  {
    id: 'lectura',
    titulo: 'Agrandar la letra de tu página: el botón “Aa”',
    pasos: ['Está arriba a la derecha de tu página, y lo usa cada cliente si quiere.', '“Letra más grande” agranda los textos. “Más contraste” los marca más y saca la foto de fondo.', 'Cada uno lo cambia solo en su teléfono o computadora: los demás siguen viendo la página como la armaste.'],
    frases: ['que es el boton aa', 'letra mas grande', 'agrandar la letra', 'letra muy chica', 'no se lee bien', 'los clientes no pueden leer', 'mas contraste', 'accesibilidad', 'aumentar el tamaño del texto'],
  },

  // ----- Lo que la página NO hace: mejor decirlo que dejarlos buscando -----
  {
    id: 'cobrar',
    titulo: 'Cobrar con tarjeta, transferencia o Mercado Pago',
    pasos: ['La página no cobra: solo toma el pedido.', 'Arreglá el pago con el cliente por WhatsApp o al entregar.', 'Si aceptás transferencia, podés avisarlo en “Mi negocio”, en “Textos de mi página” o en “Preguntas frecuentes”.'],
    ir: NEGOCIO,
    frases: ['cobrar con mercado pago', 'pagar con tarjeta', 'transferencia', 'como me pagan', 'cobrar online', 'alias', 'efectivo', 'medios de pago', 'hacer factura'],
  },
  {
    id: 'envio',
    titulo: 'Costo y zona de envío',
    pasos: ['La página no calcula el envío: el total es solo del helado.', 'Avisale el costo al cliente por WhatsApp cuando confirmás el pedido.', 'También podés dejarlo escrito en “Mi negocio”, en “Preguntas frecuentes”: por ejemplo, hasta dónde llegás y cuánto sale.'],
    ir: NEGOCIO,
    frases: ['cobrar el envio', 'costo de delivery', 'zona de entrega', 'cuanto sale el envio', 'hasta donde llevamos', 'poner precio al delivery', 'repartidor'],
  },
  {
    id: 'problema',
    titulo: 'Algo no funciona',
    pasos: ['Fijate si tenés internet: probá abrir otra página.', 'Cerrá la página y volvé a abrirla.', 'Si sigue igual, sacale una captura de pantalla y mandásela a quien te hizo la página, contando qué estabas haciendo.'],
    frases: ['no funciona', 'no anda', 'se rompio la pagina', 'da error', 'no carga', 'esta caida', 'no me deja guardar', 'se tildo', 'hablar con alguien', 'necesito ayuda', 'soporte tecnico'],
  },
];
