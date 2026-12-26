import { Idioma } from '../idiomas/idioma';

import type { Zona } from './ubicacion';

// Modelos de datos de la plataforma. Coinciden con las tablas del esquema
// plataforma_negocios (ver supabase/esquema.sql).

export type TipoSolicitud = 'pedido';

/** Cómo se comporta el formulario de pedidos: lo define la base, no el código. */
export interface ConfigModulo {
  pide_fecha: boolean;
  /** 'hoy' = el día ya viene puesto en hoy; el cliente lo cambia si encarga para otro. */
  fecha_por_defecto?: 'hoy' | 'ninguna';
  pide_hora: boolean;
  /** Retiro en el local o envío a domicilio. */
  pide_entrega: boolean;
}

/** Textos que se pueden personalizar: módulo -> rubro -> negocio. */
export interface Textos {
  item_singular: string;
  item_plural: string;
  menu_items: string;
  titulo_items: string;
  texto_items: string;
  solicitud_singular: string;
  solicitud_plural: string;
  menu_formulario: string;
  titulo_formulario: string;
  texto_formulario: string;
  boton_formulario: string;
  etiqueta_fecha: string;
  etiqueta_hora: string;
  etiqueta_notas: string;
  saludo_whatsapp: string;
  titulo_manana: string;
  eslogan: string;
  presentacion: string;
  texto_pie: string;
  /** Cartel de arriba de todo (por ejemplo, el de página de muestra). Vacío = no se ve. */
  aviso: string;
}

export interface Estado {
  id: string;
  nombre: string;
}

export interface Modulo {
  id: string;
  nombre: string;
  tipo_solicitud: TipoSolicitud;
  config: ConfigModulo;
  textos: Partial<Textos>;
  estados: Estado[];
  orden: number;
}

export interface Rubro {
  id: string;
  nombre: string;
  modulo_id: string;
  secciones: string[];
  textos: Partial<Textos>;
  paleta: { primario?: string; fondo?: string };
  figura: string;
  activo: boolean;
  orden: number;
}

export interface Horario {
  dias: string;
  horas: string;
}

export interface Pregunta {
  pregunta: string;
  respuesta: string;
}

export interface Negocio {
  id: string;
  slug: string;
  nombre: string;
  rubro_id: string;
  textos: Partial<Textos>;
  preguntas: Pregunta[];
  horarios: Horario[];
  logo_url: string | null;
  /** Ícono de la pestaña. null = se usa el logo o las iniciales. */
  favicon_url: string | null;
  /** Foto grande del inicio. null = se ve el dibujo del rubro. */
  portada_url: string | null;
  usar_iniciales: boolean;
  color_primario: string;
  fondo_tipo: 'color' | 'imagen';
  fondo_color: string;
  fondo_imagen_url: string | null;
  fondo_imagen_tono: string | null;
  fondo_ajuste: 'rellenar' | 'mosaico' | 'centrar';
  fondo_suavizado: number;
  direccion: string;
  localidad: string;
  maps_url: string;
  telefono: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
  moneda: string;
  mostrar_precios: boolean;
  zona_horaria: string;
  es_ejemplo: boolean;
  /** Idioma del panel y de la página pública. Lo elige el dueño. */
  idioma: Idioma;
  activo: boolean;
  borrado_en: string | null;
  creado_en: string;
  actualizado_en: string;
}

/** Campos del negocio que el dueño puede editar desde el panel. */
export const CAMPOS_EDITABLES_NEGOCIO = [
  'nombre', 'textos', 'preguntas', 'horarios', 'logo_url', 'favicon_url', 'portada_url', 'usar_iniciales', 'color_primario',
  'fondo_tipo', 'fondo_color', 'fondo_imagen_url', 'fondo_imagen_tono', 'fondo_ajuste', 'fondo_suavizado',
  'direccion', 'localidad', 'maps_url', 'telefono', 'whatsapp', 'instagram', 'facebook', 'moneda', 'mostrar_precios', 'idioma',
] as const satisfies readonly (keyof Negocio)[];

/**
 * Qué es cada renglón del menú:
 * - 'gusto': sin precio; `alcanza_gramos` dice cuánto queda.
 * - 'tamano': el pote, con su precio, su peso y cuántos gustos entran.
 * - 'producto': todo lo demás (postres, tortas, extras).
 */
export type Clase = 'producto' | 'tamano' | 'gusto';

/** Un gusto, un tamaño de pote, un postre... */
export interface Item {
  id: string;
  negocio_id: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  precio: number | null;
  unidad: string;
  foto_url: string | null;
  clase: Clase;
  /** Solo tamaños: cuánto pesa el pote. */
  gramos: number | null;
  /** Solo tamaños: cuántos gustos entran como máximo. */
  max_gustos: number | null;
  /** Solo gustos: null = hay de sobra; 0 = se terminó; 500 = alcanza para tamaños de hasta 500 g. */
  alcanza_gramos: number | null;
  activo: boolean;
  destacado: boolean;
  orden: number;
  borrado_en: string | null;
  creado_en: string;
  actualizado_en: string;
}

/** Campos de un ítem que el dueño puede editar. */
export const CAMPOS_EDITABLES_ITEM = [
  'nombre', 'descripcion', 'categoria', 'precio', 'unidad',
  'foto_url', 'gramos', 'max_gustos', 'alcanza_gramos', 'activo', 'destacado', 'orden', 'borrado_en',
] as const satisfies readonly (keyof Item)[];

/** Renglón de un pedido (se guarda como JSON dentro del pedido). */
export interface RenglonPedido {
  item_id: string | null;
  nombre: string;
  cantidad: number;
  precio: number | null;
  unidad: string;
  /** Nombres de los gustos, si es un pote. */
  gustos?: string[];
}

/** Pedido de un cliente. */
export interface Pedido {
  id: string;
  negocio_id: string;
  tipo: TipoSolicitud;
  nombre: string;
  telefono: string;
  fecha: string | null;
  hora: string;
  modalidad: '' | 'retiro' | 'envio';
  direccion: string;
  items: RenglonPedido[];
  notas: string;
  total_estimado: number | null;
  estado: string;
  borrado_en: string | null;
  creado_en: string;
  actualizado_en: string;
}

/** Lo que manda el formulario público. */
export type NuevoPedido = Pick<
  Pedido,
  'negocio_id' | 'tipo' | 'nombre' | 'telefono' | 'fecha' | 'hora' | 'modalidad' | 'direccion' | 'items' | 'notas' | 'total_estimado'
>;

export type OrigenVisita = 'Google' | 'Instagram' | 'Facebook' | 'WhatsApp' | 'Bing' | 'Otro sitio' | 'Directo';

/** Visita anónima: nada que identifique a la persona. */
export interface NuevaVisita extends Zona {
  negocio_id: string;
  ruta: string;
  origen: OrigenVisita;
  celular: boolean;
}

export type TipoRegistro = 'empezo_pedido' | 'pedido_fallido' | 'error' | 'entro_panel' | 'entrega';

/** Anotación técnica para el programador. NUNCA lleva datos de los clientes. */
export interface NuevoRegistro extends Zona {
  negocio_id: string;
  tipo: TipoRegistro;
  detalle: string;
  pantalla: string;
  celular: boolean;
}

/** Lo que ve el programador en /programador. */
export interface TableroProgramador {
  dias: number;
  negocios: {
    slug: string; nombre: string; es_ejemplo: boolean;
    visitas: number; empezados: number; pedidos: number; errores: number;
    ultimo_pedido: string | null; ultimo_ingreso: string | null; ultimo_cambio: string | null;
  }[];
  zonas: { zona: string; cantidad: number }[];
  visitas: {
    id: number; creado_en: string; negocio: string; ruta: string; origen: string; celular: boolean;
    ciudad: string | null; region: string | null; pais: string | null; lat: number | null; lon: number | null;
  }[];
  registro: {
    id: number; creado_en: string; tipo: TipoRegistro; detalle: string; pantalla: string;
    celular: boolean; ciudad: string | null; negocio: string;
  }[];
}

export type ColumnaActividad =
  'fecha' | 'negocio' | 'que' | 'pantalla' | 'detalle' | 'origen' | 'equipo' | 'ciudad' | 'region' | 'pais' | 'lat' | 'lon';

/** Trae solo las columnas pedidas; `cantidad`, únicamente si se agrupó. */
export type FilaActividad = Partial<Record<ColumnaActividad, string | number | null>> & { cantidad?: number };

export interface Actividad {
  /** Cuántas hay en el período, aunque se muestren menos filas. */
  total: number;
  filas: FilaActividad[];
}

/** Versión anterior de una fila (tabla historial). */
export interface Version {
  id: number;
  negocio_id: string;
  tabla: string;
  fila_id: string;
  accion: 'edicion' | 'borrado' | 'recuperado';
  datos: Record<string, unknown>;
  creado_en: string;
}

export interface Conteo {
  cantidad: number;
}

export interface Resumen {
  dias: number;
  desde: string;
  hasta: string;
  manana: string;
  visitas_total: number;
  visitas_celular: number;
  visitas_por_dia: (Conteo & { dia: string })[];
  origenes: (Conteo & { origen: string })[];
  paginas: (Conteo & { ruta: string })[];
  pedidos_total: number;
  pedidos_pendientes: number;
  monto_estimado: number;
  pedidos_por_dia: (Conteo & { dia: string })[];
  mas_pedidos: (Conteo & { nombre: string })[];
  gustos_mas_pedidos: (Conteo & { nombre: string })[];
  para_manana: (Conteo & { nombre: string; unidad: string; pedidos: number })[];
  tasa: number;
}

/** Un negocio con todo lo que hace falta para mostrarlo. */
export interface NegocioCompleto {
  negocio: Negocio;
  rubro: Rubro;
  modulo: Modulo;
}

/** Respaldo completo de un negocio (incluye la papelera). */
export interface Respaldo {
  formato: 'plataforma-negocios';
  version: 1;
  generado_en: string;
  negocio: Negocio;
  items: Item[];
  pedidos: Pedido[];
  historial: Version[];
}

/** Todo lo de un negocio, para entregárselo al dueño (solo programador). */
export interface DatosDeEntrega {
  negocio: Negocio;
  items: Item[];
  pedidos: Pedido[];
  historial: Version[];
  visitas: { dia: string; cantidad: number }[];
}

/** Usuario logueado (lo mínimo que necesita la app). */
export interface Usuario {
  id: string;
  email: string;
}
