import { Signal } from '@angular/core';
import {
  Actividad, ColumnaActividad, DatosDeEntrega, Item, Negocio, NegocioCompleto, NuevaVisita, NuevoPedido, NuevoRegistro, Pedido, Resumen, TableroProgramador, Usuario, Version,
} from './modelos';

/**
 * REPOSITORIO: toda la persistencia pasa por acá.
 *
 * Los componentes inyectan esta clase abstracta y nunca hablan directo con
 * Supabase. La implementación real está en repositorio-supabase.ts y se
 * enchufa en app.config.ts. Si mañana hace falta un backend propio, alcanza
 * con escribir otra clase que extienda Repositorio y cambiar ese provider.
 */
export abstract class Repositorio {
  // ---------- Parte pública ----------

  /** Busca un negocio por su slug, con su rubro y su módulo. */
  abstract cargarNegocio(slug: string): Promise<NegocioCompleto | null>;

  /** Ítems visibles para el público (activos y no borrados). */
  abstract listarItemsPublicos(negocioId: string): Promise<Item[]>;

  /** Guarda un pedido. */
  abstract crearPedido(pedido: NuevoPedido): Promise<void>;

  /** Registra una visita anónima. Nunca debe romper la página. */
  abstract registrarVisita(visita: NuevaVisita): Promise<void>;

  /** Anota algo para el programador. Nunca debe romper la página. */
  abstract anotar(registro: NuevoRegistro): Promise<void>;

  // ---------- Programador ----------

  /** Uso y errores de todas las páginas. La base solo se lo da al programador. */
  abstract tablero(rubro: string, dias: number): Promise<TableroProgramador>;
  abstract actividad(rubro: string, dias: number, columnas: ColumnaActividad[], agrupar: boolean, soloVisitas: boolean): Promise<Actividad>;

  /** Todo lo de un negocio, con sus pedidos. Queda anotado en el registro. */
  abstract exportarNegocio(slug: string): Promise<DatosDeEntrega>;

  // ---------- Panel del dueño ----------

  /** ¿El usuario logueado administra este negocio? */
  abstract esAdmin(negocioId: string): Promise<boolean>;

  /** Todos los ítems del negocio, incluidos los ocultos y la papelera. */
  abstract listarItemsAdmin(negocioId: string): Promise<Item[]>;

  abstract obtenerItem(id: string): Promise<Item | null>;

  abstract crearItem(item: Partial<Item> & Pick<Item, 'negocio_id' | 'nombre'>): Promise<Item>;

  /** Edita un ítem. Borrar es mandar a la papelera: { borrado_en: fecha }. */
  abstract actualizarItem(id: string, cambios: Partial<Item>): Promise<void>;

  abstract actualizarNegocio(id: string, cambios: Partial<Negocio>): Promise<void>;

  /** Pedidos del negocio, incluidos los de la papelera. */
  abstract listarPedidos(negocioId: string): Promise<Pedido[]>;

  abstract actualizarPedido(id: string, cambios: Partial<Pick<Pedido, 'estado' | 'notas' | 'fecha' | 'hora' | 'borrado_en'>>): Promise<void>;

  /** Versiones anteriores de una fila (la más nueva primero). */
  abstract listarVersiones(negocioId: string, tabla: 'items' | 'negocios' | 'pedidos', filaId: string): Promise<Version[]>;

  /** Todo el historial del negocio (para el respaldo). */
  abstract listarHistorial(negocioId: string): Promise<Version[]>;

  /** "Usar esta versión". */
  abstract restaurarVersion(idVersion: number): Promise<void>;

  /** Resumen de visitas y pedidos de los últimos 7, 15 o 30 días. */
  abstract resumen(negocioId: string, dias: number): Promise<Resumen>;

  /** Sube una imagen a la carpeta del negocio y devuelve su dirección pública. */
  abstract subirImagen(negocioId: string, imagen: Blob, carpeta: string): Promise<string>;
}

/**
 * AUTENTICACIÓN: inicio de sesión del dueño, también detrás de una clase
 * abstracta para que los componentes no dependan de Supabase Auth.
 */
export abstract class Autenticacion {
  /** Usuario logueado, o null. */
  abstract readonly usuario: Signal<Usuario | null>;

  /** Se resuelve cuando ya se sabe si había una sesión guardada. */
  abstract listo(): Promise<void>;

  abstract ingresar(email: string, clave: string): Promise<void>;

  abstract salir(): Promise<void>;

  abstract cambiarClave(nueva: string): Promise<void>;
}
