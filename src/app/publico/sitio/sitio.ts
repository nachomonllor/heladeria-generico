import { TrPipe } from '../../idiomas/tr.pipe';
import { Component, DOCUMENT, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { tr } from '../../idiomas/idioma';
import { environment } from '../../../environments/environment';
import { LogoNegocio } from '../../compartido/logo-negocio/logo-negocio';
import { Carrito } from '../../nucleo/carrito';
import { ponerFavicon } from '../../nucleo/favicon';
import { Lectura } from '../../nucleo/lectura';
import { NegocioActual, slugDeRuta } from '../../nucleo/negocio-actual';
import { Registro } from '../../nucleo/registro';
import { conMasContraste } from '../../nucleo/tema';
import { enlaceInstagram, enlaceWhatsapp } from '../../nucleo/utilidades';
import { Visitas } from '../../nucleo/visitas';
import { BotonLectura } from '../boton-lectura/boton-lectura';

/**
 * Marco del sitio público de un negocio: encabezado, menú, pie, fondo y
 * botón de WhatsApp. Adentro se dibuja cada página (inicio, catálogo, etc.).
 */
@Component({
  selector: 'app-sitio',
  imports: [TrPipe, RouterOutlet, RouterLink, RouterLinkActive, LogoNegocio, BotonLectura],
  templateUrl: './sitio.html',
  styleUrl: './sitio.scss',
})
export class Sitio {
  protected readonly actual = inject(NegocioActual);
  protected readonly carrito = inject(Carrito);
  private readonly lectura = inject(Lectura);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly visitas = inject(Visitas);
  private readonly registro = inject(Registro);
  private readonly titulo = inject(Title);
  private readonly meta = inject(Meta);

  protected readonly firma = environment.firma;
  /** El tema que eligió el dueño, reforzado si quien mira pidió más contraste. */
  protected readonly temaVisible = computed(() => {
    const tema = this.actual.tema();
    return tema && this.lectura.masContraste() ? conMasContraste(tema) : tema;
  });
  /** Dirección actual (cambia en cada navegación). */
  private readonly url = signal(this.router.url);

  /** Página dentro del negocio: '/', '/catalogo', '/pedir' o '/contacto'. */
  protected readonly pagina = computed(() => {
    const limpia = this.url().split('?')[0].split('#')[0];
    const base = this.actual.base();
    const resto = base && limpia.startsWith(base) ? limpia.slice(base.length) : limpia;
    return resto || '/';
  });

  protected readonly enlaceWhatsapp = computed(() => {
    const n = this.actual.negocio();
    return n?.whatsapp && this.actual.tieneSeccion('whatsapp') ? enlaceWhatsapp(n.whatsapp, tr('¡Hola! Vi la página de {x}.', { x: this.actual.nombre() })) : '';
  });
  protected readonly enlaceInstagram = computed(() => {
    const n = this.actual.negocio();
    return n && this.actual.tieneSeccion('redes') ? enlaceInstagram(n.instagram) : '';
  });

  /**
   * Cartel de arriba. Una página de muestra SIEMPRE tiene que decir que lo es:
   * un cliente no puede creer que le está pidiendo a la heladería de verdad.
   */
  protected readonly aviso = computed(
    () => this.actual.textos().aviso || (this.actual.negocio()?.es_ejemplo ? tr('Sitio de demostración · negocio ficticio') : ''),
  );

  constructor() {
    void this.actual.cargar(slugDeRuta(this.ruta));

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe((e) => this.url.set(e.urlAfterRedirects));

    // Cuando llega el negocio: carrito propio, ítems, título e ícono de la pestaña.
    effect(() => {
      const n = this.actual.negocio();
      if (!n) return;
      this.carrito.usar(n.id);
      void this.actual.cargarItems();
      this.titulo.setTitle(this.actual.nombre());
      ponerFavicon(n);
    });

    // Eligió algo del menú: sirve para saber cuántos empiezan un pedido y no lo mandan.
    effect(() => {
      if (this.carrito.unidades() > 0) this.registro.anotar('empezo_pedido');
    });

    // Letra más grande: todas las medidas de texto salen de la raíz. En el panel no se aplica.
    const raiz = inject(DOCUMENT).documentElement;
    effect(() => {
      raiz.classList.toggle('letra-grande', this.lectura.letraGrande());
    });
    inject(DestroyRef).onDestroy(() => raiz.classList.remove('letra-grande'));

    // Las páginas de muestra no tienen que aparecer en Google.
    effect(() => {
      if (this.aviso()) this.meta.updateTag({ name: 'robots', content: 'noindex' });
      else this.meta.removeTag('name="robots"');
    });

    // Registro de visitas: una por página por sesión (ver nucleo/visitas.ts).
    effect(() => {
      const n = this.actual.negocio();
      const pagina = this.pagina();
      if (n) void this.visitas.registrar(n.id, pagina);
    });
  }
}
