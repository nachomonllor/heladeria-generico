import { Injectable, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, ActivatedRouteSnapshot } from '@angular/router';
import { environment } from '../../environments/environment';
import { tr, usarIdioma } from '../idiomas/idioma';
import { Item, Negocio, NegocioCompleto, Textos } from './modelos';
import { Repositorio } from './repositorio';
import { calcularTema } from './tema';
import { juntarTextos } from './utilidades';

/** Slug de la heladería: el primer tramo de la URL o, en la raíz, la principal. */
export function slugDeRuta(ruta: ActivatedRoute | ActivatedRouteSnapshot): string {
  const foto = ruta instanceof ActivatedRoute ? ruta.snapshot : ruta;
  for (const tramo of foto.pathFromRoot) {
    const slug = tramo.paramMap.get('slug');
    if (slug) return slug;
  }
  return environment.negocioPrincipal;
}

/** Prefijo de las rutas: '' para la heladería principal, '/<slug>' para las demás. */
export function baseDe(slug: string): string {
  return slug === environment.negocioPrincipal ? '' : `/${slug}`;
}

/**
 * Estado del negocio que se está viendo (sitio público o panel).
 * Lo comparten todos los componentes para no pedir los mismos datos dos veces.
 */
@Injectable({ providedIn: 'root' })
export class NegocioActual {
  private readonly repo = inject(Repositorio);

  readonly completo = signal<NegocioCompleto | null>(null);
  readonly estado = signal<'cargando' | 'listo' | 'no-existe' | 'error'>('cargando');
  readonly mensajeError = signal('');
  /** Ítems visibles para el público. */
  readonly items = signal<Item[]>([]);
  readonly gustos = computed(() => this.items().filter((i) => i.clase === 'gusto'));
  readonly tamanos = computed(() => this.items().filter((i) => i.clase === 'tamano'));
  readonly productos = computed(() => this.items().filter((i) => i.clase === 'producto'));

  readonly negocio = computed(() => this.completo()?.negocio ?? null);
  readonly rubro = computed(() => this.completo()?.rubro ?? null);
  readonly modulo = computed(() => this.completo()?.modulo ?? null);
  readonly config = computed(() => this.completo()?.modulo.config ?? null);
  /** Textos finales: módulo -> rubro -> negocio. */
  readonly textos = computed(() => {
    const c = this.completo();
    const juntos = juntarTextos(c?.modulo.textos ?? {}, c?.rubro.textos ?? {}, c?.negocio.textos ?? {});
    // Los sugeridos tienen traducción; lo que escribió el dueño queda como lo escribió.
    return Object.fromEntries(Object.entries(juntos).map(([clave, texto]) => [clave, tr(texto)])) as unknown as Textos;
  });
  /** Nombre para mostrar (el de muestra también se traduce). */
  readonly nombre = computed(() => tr(this.negocio()?.nombre ?? ''));
  /** Colores y fondo calculados a partir de lo que eligió el dueño. */
  readonly tema = computed(() => {
    const n = this.negocio();
    return n ? calcularTema(n) : null;
  });
  /** Prefijo de las rutas: '' o '/<slug>'. */
  readonly base = computed(() => baseDe(this.negocio()?.slug ?? this.slugPedido));

  private slugPedido = '';
  private cargaEnCurso: Promise<NegocioCompleto | null> | null = null;

  /** ¿El rubro muestra esta sección común (horarios, ubicacion, preguntas...)? */
  tieneSeccion(seccion: string): boolean {
    return this.rubro()?.secciones.includes(seccion) ?? false;
  }

  /** Arma una ruta interna del negocio: enlace('catalogo') -> '/<slug>/catalogo'. */
  enlace(ruta = ''): string {
    const limpio = ruta.replace(/^\/+/, '');
    return `${this.base()}/${limpio}`.replace(/\/+$/, '') || '/';
  }

  /** Carga el negocio (si ya está cargado, lo devuelve sin volver a pedirlo). */
  async cargar(slug: string, forzar = false): Promise<NegocioCompleto | null> {
    if (!forzar && this.completo()?.negocio.slug === slug && this.estado() === 'listo') {
      return this.completo();
    }
    if (!forzar && this.cargaEnCurso && this.slugPedido === slug) {
      return this.cargaEnCurso;
    }
    this.slugPedido = slug;
    if (this.completo()?.negocio.slug !== slug) {
      this.completo.set(null);
      this.items.set([]);
      this.estado.set('cargando');
    }
    this.cargaEnCurso = this.pedir(slug);
    return this.cargaEnCurso;
  }

  private async pedir(slug: string): Promise<NegocioCompleto | null> {
    try {
      const completo = slug ? await this.repo.cargarNegocio(slug) : null;
      // La base la comparten otros rubros: acá solo se muestran heladerías.
      if (!completo || completo.rubro.id !== environment.rubro) {
        this.estado.set('no-existe');
        return null;
      }
      // Antes de mostrar nada. Si el archivo del idioma no baja, se ve en español.
      await usarIdioma(completo.negocio.idioma ?? 'es').catch(() => undefined);
      this.completo.set(completo);
      this.estado.set('listo');
      return completo;
    } catch (e) {
      this.mensajeError.set(e instanceof Error ? e.message : 'No se pudo cargar el negocio.');
      this.estado.set('error');
      return null;
    } finally {
      this.cargaEnCurso = null;
    }
  }

  /** Carga los ítems públicos del negocio actual. */
  async cargarItems(): Promise<void> {
    const n = this.negocio();
    if (!n) return;
    try {
      this.items.set(await this.repo.listarItemsPublicos(n.id));
    } catch {
      this.items.set([]);
    }
  }

  /** Vuelve a pedir los ítems para ver si se terminó algo. Si falla, quedan los que había. */
  async refrescarItems(): Promise<void> {
    const n = this.negocio();
    if (!n) return;
    try {
      this.items.set(await this.repo.listarItemsPublicos(n.id));
    } catch {
      // Sin conexión: el error, si lo hay, aparece al guardar el pedido.
    }
  }

  /** Aplica cambios ya guardados sin volver a pedir todo (panel del dueño). */
  aplicar(cambios: Partial<Negocio>): void {
    const c = this.completo();
    if (c) this.completo.set({ ...c, negocio: { ...c.negocio, ...cambios } });
  }
}
