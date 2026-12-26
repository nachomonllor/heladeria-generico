import { Injectable, Signal, inject, signal } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { tr } from '../idiomas/idioma';
import { environment } from '../../environments/environment';
import {
  Actividad, ColumnaActividad, DatosDeEntrega, Item, Modulo, Negocio, NegocioCompleto, NuevaVisita, NuevoPedido, NuevoRegistro, Pedido, Resumen, Rubro, TableroProgramador, Usuario, Version,
} from './modelos';
import { Autenticacion, Repositorio } from './repositorio';

/** Error con un mensaje que se le puede mostrar al dueño tal cual. */
export class ErrorDeDatos extends Error {}

/** Cliente único de Supabase, compartido por el repositorio y la autenticación. */
@Injectable({ providedIn: 'root' })
export class ClienteSupabase {
  // Sin tipos generados: el esquema es configurable desde environment.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly cliente: SupabaseClient<any, any, any> = createClient(environment.supabase.url, environment.supabase.clave, {
    db: { schema: environment.supabase.esquema },
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
}

/** Pasa los errores de Supabase a mensajes en castellano, sin jerga. */
function traducir(error: { message?: string; code?: string } | null | undefined, accion: string): ErrorDeDatos {
  const texto = (error?.message ?? '').toLowerCase();
  if (error?.code === '42501' || texto.includes('row-level security') || texto.includes('permission denied')) {
    return new ErrorDeDatos(tr('No tenés permiso para {x}. Probá cerrar sesión y volver a entrar.', { x: tr(accion) }));
  }
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return new ErrorDeDatos(tr('No se pudo {x}: revisá tu conexión a internet y probá de nuevo.', { x: tr(accion) }));
  }
  if (texto.includes('invalid login credentials')) {
    return new ErrorDeDatos(tr('El email o la contraseña no son correctos.'));
  }
  return new ErrorDeDatos(tr('No se pudo {x}. Probá de nuevo en un rato.', { x: tr(accion) }));
}

/** Implementación del repositorio contra Supabase (PostgREST + Storage). */
@Injectable()
export class RepositorioSupabase extends Repositorio {
  private readonly bd = inject(ClienteSupabase).cliente;

  // ---------- Parte pública ----------

  async cargarNegocio(slug: string): Promise<NegocioCompleto | null> {
    const negocios = await this.bd.from('negocios').select('*').eq('slug', slug).is('borrado_en', null);
    if (negocios.error) throw traducir(negocios.error, 'cargar el negocio');
    const negocio = (negocios.data ?? [])[0] as Negocio | undefined;
    if (!negocio) return null;

    const rubros = await this.bd.from('rubros').select('*').eq('id', negocio.rubro_id);
    const rubro = (rubros.data ?? [])[0] as Rubro | undefined;
    if (rubros.error || !rubro) throw traducir(rubros.error, 'cargar el rubro del negocio');

    const modulos = await this.bd.from('modulos').select('*').eq('id', rubro.modulo_id);
    const modulo = (modulos.data ?? [])[0] as Modulo | undefined;
    if (modulos.error || !modulo) throw traducir(modulos.error, 'cargar el módulo del negocio');

    return { negocio, rubro, modulo };
  }

  async listarItemsPublicos(negocioId: string): Promise<Item[]> {
    const { data, error } = await this.bd
      .from('items').select('*')
      .eq('negocio_id', negocioId).eq('activo', true).is('borrado_en', null)
      .order('orden').order('creado_en');
    if (error) throw traducir(error, 'cargar la lista');
    return (data ?? []) as Item[];
  }

  async crearPedido(pedido: NuevoPedido): Promise<void> {
    // Sin .select(): el público puede insertar pero no leer pedidos.
    const { error } = await this.bd.from('pedidos').insert(pedido);
    if (error) throw traducir(error, 'guardar el pedido');
  }

  async registrarVisita(visita: NuevaVisita): Promise<void> {
    try {
      await this.bd.from('visitas').insert(visita);
    } catch {
      // Una visita que no se pudo registrar nunca tiene que romper la página.
    }
  }

  async anotar(registro: NuevoRegistro): Promise<void> {
    try {
      await this.bd.from('registro').insert(registro);
    } catch {
      // Igual que con las visitas: si no se pudo anotar, no pasa nada.
    }
  }

  // ---------- Programador ----------

  async tablero(rubro: string, dias: number): Promise<TableroProgramador> {
    const { data, error } = await this.bd.rpc('tablero_programador', { p_rubro: rubro, p_dias: dias });
    if (error || !data) throw traducir(error, 'ver esta página');
    return data as TableroProgramador;
  }

  async actividad(rubro: string, dias: number, columnas: ColumnaActividad[], agrupar: boolean, soloVisitas: boolean): Promise<Actividad> {
    const { data, error } = await this.bd.rpc('actividad_programador', {
      p_rubro: rubro, p_dias: dias, p_columnas: columnas, p_agrupar: agrupar, p_solo_visitas: soloVisitas,
    });
    if (error || !data) throw traducir(error, 'ver la actividad');
    return data as Actividad;
  }

  async exportarNegocio(slug: string): Promise<DatosDeEntrega> {
    const { data, error } = await this.bd.rpc('exportar_negocio', { p_slug: slug });
    if (error || !data) throw traducir(error, 'descargar los datos');
    return data as DatosDeEntrega;
  }

  // ---------- Panel del dueño ----------

  async esAdmin(negocioId: string): Promise<boolean> {
    const { data, error } = await this.bd.rpc('es_admin', { p_negocio: negocioId });
    return !error && data === true;
  }

  async listarItemsAdmin(negocioId: string): Promise<Item[]> {
    const { data, error } = await this.bd
      .from('items').select('*').eq('negocio_id', negocioId).order('orden').order('creado_en');
    if (error) throw traducir(error, 'cargar la lista');
    return (data ?? []) as Item[];
  }

  async obtenerItem(id: string): Promise<Item | null> {
    const { data, error } = await this.bd.from('items').select('*').eq('id', id);
    if (error) throw traducir(error, 'abrir la ficha');
    return ((data ?? [])[0] as Item | undefined) ?? null;
  }

  async crearItem(item: Partial<Item> & Pick<Item, 'negocio_id' | 'nombre'>): Promise<Item> {
    const { data, error } = await this.bd.from('items').insert(item).select('*');
    const creado = (data ?? [])[0] as Item | undefined;
    if (error || !creado) throw traducir(error, 'guardar');
    return creado;
  }

  async actualizarItem(id: string, cambios: Partial<Item>): Promise<void> {
    const { data, error } = await this.bd.from('items').update(cambios).eq('id', id).select('id');
    if (error || !(data ?? []).length) throw traducir(error ?? { code: '42501' }, 'guardar los cambios');
  }

  async actualizarNegocio(id: string, cambios: Partial<Negocio>): Promise<void> {
    const { data, error } = await this.bd.from('negocios').update(cambios).eq('id', id).select('id');
    if (error || !(data ?? []).length) throw traducir(error ?? { code: '42501' }, 'guardar los cambios');
  }

  async listarPedidos(negocioId: string): Promise<Pedido[]> {
    const { data, error } = await this.bd
      .from('pedidos').select('*').eq('negocio_id', negocioId).order('creado_en', { ascending: false }).limit(500);
    if (error) throw traducir(error, 'cargar la lista');
    return (data ?? []) as Pedido[];
  }

  async actualizarPedido(id: string, cambios: Partial<Pick<Pedido, 'estado' | 'notas' | 'fecha' | 'hora' | 'borrado_en'>>): Promise<void> {
    const { data, error } = await this.bd.from('pedidos').update(cambios).eq('id', id).select('id');
    if (error || !(data ?? []).length) throw traducir(error ?? { code: '42501' }, 'guardar los cambios');
  }

  async listarVersiones(negocioId: string, tabla: 'items' | 'negocios' | 'pedidos', filaId: string): Promise<Version[]> {
    const { data, error } = await this.bd
      .from('historial').select('*')
      .eq('negocio_id', negocioId).eq('tabla', tabla).eq('fila_id', filaId)
      .order('id', { ascending: false }).limit(30);
    if (error) throw traducir(error, 'cargar las versiones anteriores');
    return (data ?? []) as Version[];
  }

  async listarHistorial(negocioId: string): Promise<Version[]> {
    const { data, error } = await this.bd
      .from('historial').select('*').eq('negocio_id', negocioId).order('id', { ascending: false }).limit(2000);
    if (error) throw traducir(error, 'cargar el historial');
    return (data ?? []) as Version[];
  }

  async restaurarVersion(idVersion: number): Promise<void> {
    const { error } = await this.bd.rpc('restaurar_version', { p_historial: idVersion });
    if (error) throw traducir(error, 'usar esa versión');
  }

  async resumen(negocioId: string, dias: number): Promise<Resumen> {
    const { data, error } = await this.bd.rpc('resumen', { p_negocio: negocioId, p_dias: dias });
    if (error || !data) throw traducir(error, 'cargar el resumen');
    return data as Resumen;
  }

  async subirImagen(negocioId: string, imagen: Blob, carpeta: string): Promise<string> {
    // Una carpeta por negocio. Cada foto tiene nombre único: nunca se pisa otra.
    const extension = imagen.type === 'image/webp' ? 'webp' : imagen.type === 'image/png' ? 'png' : 'jpg';
    const ruta = `${negocioId}/${carpeta}/${crypto.randomUUID()}.${extension}`;
    const almacen = this.bd.storage.from(environment.supabase.bucket);
    const { error } = await almacen.upload(ruta, imagen, { contentType: imagen.type, cacheControl: '31536000', upsert: false });
    if (error) throw traducir(error, 'subir la foto');
    return almacen.getPublicUrl(ruta).data.publicUrl;
  }
}

/** Implementación de la autenticación con Supabase Auth. */
@Injectable()
export class AutenticacionSupabase extends Autenticacion {
  private readonly auth = inject(ClienteSupabase).cliente.auth;
  private readonly _usuario = signal<Usuario | null>(null);
  readonly usuario: Signal<Usuario | null> = this._usuario.asReadonly();
  private readonly inicio: Promise<void>;

  constructor() {
    super();
    // Sesión guardada de una visita anterior (si la hay).
    this.inicio = this.auth.getSession().then(({ data }) => this.guardar(data.session?.user)).catch(() => undefined);
    // Cambios posteriores: ingreso, salida, renovación del token.
    this.auth.onAuthStateChange((_evento, sesion) => this.guardar(sesion?.user));
  }

  private guardar(usuario: { id: string; email?: string } | null | undefined): void {
    this._usuario.set(usuario ? { id: usuario.id, email: usuario.email ?? '' } : null);
  }

  listo(): Promise<void> {
    return this.inicio;
  }

  async ingresar(email: string, clave: string): Promise<void> {
    const { data, error } = await this.auth.signInWithPassword({ email: email.trim(), password: clave });
    if (error) throw traducir(error, 'ingresar');
    this.guardar(data.user);
  }

  async salir(): Promise<void> {
    await this.auth.signOut();
    this._usuario.set(null);
  }

  async cambiarClave(nueva: string): Promise<void> {
    const { error } = await this.auth.updateUser({ password: nueva });
    if (error) throw traducir(error, 'cambiar la contraseña');
  }
}
