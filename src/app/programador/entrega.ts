import { Clase, DatosDeEntrega, Item, Respaldo } from '../nucleo/modelos';
import { Celda, armarPlanilla } from '../nucleo/planilla';
import { formatearMomento, hoy, juntarTextos, textoRenglon } from '../nucleo/utilidades';
import { ArchivoZip, armarZip } from '../nucleo/zip';

/**
 * ENTREGA: todo lo de una heladería en un solo .zip con carpetas, para dárselo
 * al dueño si corta el servicio. Lo abre cualquiera: fotos en JPG, planillas de
 * Excel y textos. El respaldo.json es la copia completa, por si vuelve.
 */
export interface Entrega {
  nombre: string;
  contenido: Uint8Array;
  fotos: number;
  /** Fotos que no se pudieron bajar: hay que avisarlo, no pasarlo por alto. */
  faltantes: string[];
}

/** Nombre válido como archivo en cualquier compu o celular. */
export function nombreDeArchivo(texto: string): string {
  const limpio = texto.normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return limpio || 'sin nombre';
}

/** Baja una foto y la pasa a JPG, que se abre en cualquier lado. Los PNG quedan como están. */
async function bajarFoto(url: string): Promise<{ datos: Uint8Array; extension: string }> {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`No se pudo bajar (${respuesta.status})`);
  const original = await respuesta.blob();
  const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());
  if (original.type === 'image/png') return { datos: await bytes(original), extension: 'png' };
  if (original.type === 'image/jpeg') return { datos: await bytes(original), extension: 'jpg' };
  try {
    const imagen = await createImageBitmap(original);
    const lienzo = document.createElement('canvas');
    lienzo.width = imagen.width;
    lienzo.height = imagen.height;
    const ctx = lienzo.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(imagen, 0, 0);
    const jpg = await new Promise<Blob | null>((r) => lienzo.toBlob((b) => r(b), 'image/jpeg', 0.92));
    if (jpg) return { datos: await bytes(jpg), extension: 'jpg' };
  } catch {
    // Si no se puede convertir, se entrega tal cual.
  }
  return { datos: await bytes(original), extension: original.type.split('/')[1]?.replace(/[^a-z0-9]/g, '') || 'img' };
}

const TIPOS: Record<Clase, string> = { gusto: 'Gusto', tamano: 'Tamaño', producto: 'Producto' };

export async function armarEntrega(datos: DatosDeEntrega, avance: (texto: string) => void = () => {}): Promise<Entrega> {
  const { negocio: n, items, pedidos, historial, visitas } = datos;
  const raiz = nombreDeArchivo(n.nombre);
  const archivos: ArchivoZip[] = [];
  const agregar = (ruta: string, contenido: Uint8Array | string) => archivos.push({ ruta: `${raiz}/${ruta}`, contenido });

  // ----- Fotos: las de ahora, con su nombre, y las que hubo antes -----
  const fotos: { url: string; ruta: string }[] = [];
  const vistas = new Set<string>();
  const usados = new Set<string>();
  const sumar = (url: unknown, carpeta: string, nombre: string) => {
    if (typeof url !== 'string' || !/^https?:/.test(url) || vistas.has(url)) return;
    vistas.add(url);
    let ruta = `Fotos/${carpeta}/${nombreDeArchivo(nombre)}`;
    for (let i = 2; usados.has(ruta.toLowerCase()); i++) ruta = `Fotos/${carpeta}/${nombreDeArchivo(nombre)} ${i}`;
    usados.add(ruta.toLowerCase());
    fotos.push({ url, ruta });
  };
  for (const i of items) sumar(i.foto_url, i.borrado_en ? 'Menu - borradas' : 'Menu', i.nombre);
  sumar(n.portada_url, 'Local', 'Foto grande del inicio');
  sumar(n.logo_url, 'Local', 'Logo');
  sumar(n.favicon_url, 'Local', 'Icono de la pestaña');
  sumar(n.fondo_imagen_url, 'Local', 'Fondo');
  for (const v of historial) {
    const d = v.datos as Record<string, unknown>;
    for (const campo of ['foto_url', 'portada_url', 'logo_url', 'favicon_url', 'fondo_imagen_url']) sumar(d[campo], 'Anteriores', String(d['nombre'] ?? 'Foto'));
  }

  const faltantes: string[] = [];
  const archivoDe = new Map<string, string>();
  for (const [i, foto] of fotos.entries()) {
    avance(`Bajando foto ${i + 1} de ${fotos.length}…`);
    try {
      const { datos: contenido, extension } = await bajarFoto(foto.url);
      agregar(`${foto.ruta}.${extension}`, contenido);
      archivoDe.set(foto.url, `${foto.ruta}.${extension}`);
    } catch {
      faltantes.push(foto.ruta);
    }
  }
  avance('Armando el archivo…');

  // ----- Planillas -----
  const siNo = (v: boolean) => (v ? 'Sí' : 'No');
  const estado = (i: Item) => (i.borrado_en ? 'Borrado' : i.activo ? 'En la página' : 'Oculto');
  agregar('Menu.xlsx', armarPlanilla('Menu', ['Tipo', 'Nombre', 'Descripción', 'Categoría', 'Precio', 'Se vende por', 'Peso (g)', 'Gustos que entran', 'Queda hasta (g)', 'Estado', 'Destacado', 'Foto'],
    items.map((i): Celda[] => [TIPOS[i.clase], i.nombre, i.descripcion, i.categoria, i.precio, i.unidad, i.gramos, i.max_gustos, i.alcanza_gramos, estado(i), siNo(i.destacado), archivoDe.get(i.foto_url ?? '') ?? ''])));
  agregar('Pedidos.xlsx', armarPlanilla('Pedidos', ['Recibido', 'Cliente', 'Teléfono', 'Pedido', 'Total', 'Entrega', 'Dirección', 'Para el día', 'Horario', 'Mensaje', 'Estado', 'Borrado'],
    pedidos.map((p): Celda[] => [
      formatearMomento(p.creado_en), p.nombre, p.telefono, p.items.map(textoRenglon).join(', '), p.total_estimado,
      p.modalidad === 'envio' ? 'Envío' : p.modalidad === 'retiro' ? 'Retira' : '', p.direccion, p.fecha ?? '', p.hora, p.notas, p.estado, siNo(!!p.borrado_en),
    ])));
  agregar('Visitas por dia.xlsx', armarPlanilla('Visitas', ['Día', 'Visitas'], visitas.map((v): Celda[] => [v.dia, v.cantidad])));

  // ----- Datos y textos del negocio -----
  const t = juntarTextos(n.textos);
  const renglones = (pares: [string, string | null | undefined][]) => pares.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\r\n');
  const bloques: [string, string][] = [
    ['DATOS', renglones([
      ['Nombre', n.nombre], ['Dirección', n.direccion], ['Localidad', n.localidad], ['Google Maps', n.maps_url], ['WhatsApp', n.whatsapp],
      ['Teléfono', n.telefono], ['Instagram', n.instagram], ['Facebook', n.facebook], ['Moneda', n.moneda],
    ])],
    ['HORARIOS', n.horarios.map((h) => `${h.dias}: ${h.horas}`).join('\r\n')],
    ['TEXTOS DE LA PÁGINA', renglones([
      ['Frase principal', t.eslogan], ['Presentación', t.presentacion], ['Título del menú', t.titulo_items], ['Texto del menú', t.texto_items],
      ['Título del formulario', t.titulo_formulario], ['Texto del formulario', t.texto_formulario], ['Pie de página', t.texto_pie],
    ])],
    ['PREGUNTAS FRECUENTES', n.preguntas.map((p) => `${p.pregunta}\r\n${p.respuesta}`).join('\r\n\r\n')],
    ['COLORES', renglones([['Botones', n.color_primario], ['Fondo', n.fondo_color]])],
  ];
  // La marca del principio (BOM) hace que el Bloc de notas muestre bien los acentos.
  agregar('Datos del negocio.txt', `\ufeff${bloques.filter(([, b]) => b).map(([titulo, b]) => `${titulo}\r\n${b}`).join('\r\n\r\n')}\r\n`);

  const respaldo: Respaldo = { formato: 'plataforma-negocios', version: 1, generado_en: new Date().toISOString(), negocio: n, items, pedidos, historial };
  agregar('Copia completa/respaldo.json', JSON.stringify(respaldo, null, 2));

  agregar('LEEME.txt', `\ufeff${[
    `Todo lo de ${n.nombre}`,
    `Descargado: ${formatearMomento(respaldo.generado_en)}`,
    '',
    'Fotos: las del menú y las del local, con su nombre. En "Anteriores" están las que usaste antes.',
    `Menu.xlsx: los gustos, los tamaños y los productos (${items.length}).`,
    `Pedidos.xlsx: todos los pedidos (${pedidos.length}).`,
    'Visitas por dia.xlsx: cuánta gente entró a la página.',
    'Datos del negocio.txt: dirección, horarios y textos.',
    'Copia completa: archivo para un programador, o para volver a armar la página igual.',
    '',
    'IMPORTANTE: Pedidos.xlsx y la copia completa tienen nombres, teléfonos y direcciones de tus clientes. No los compartas.',
    ...(faltantes.length ? ['', 'Estas fotos no se pudieron descargar:', ...faltantes.map((f) => `- ${f}`)] : []),
  ].join('\r\n')}\r\n`);

  // Sin acentos: algunos navegadores y celulares los rompen al descargar o reenviar.
  const sinAcentos = raiz.normalize('NFD').replace(/[^\x20-\x7e]/g, '');
  return { nombre: `${sinAcentos} - ${hoy()}.zip`, contenido: armarZip(archivos), fotos: archivoDe.size, faltantes };
}
