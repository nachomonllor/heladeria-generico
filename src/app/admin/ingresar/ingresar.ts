import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NegocioActual, baseDe, slugDeRuta } from '../../nucleo/negocio-actual';
import { Autenticacion, Repositorio } from '../../nucleo/repositorio';
import { deBase64Url } from '../../nucleo/utilidades';

/**
 * Ingreso del dueño al panel.
 * Dos caminos: email y contraseña, o el "link de acceso directo"
 * (/<slug>/admin/ingresar#acceso=...) pensado para quien no se maneja con
 * contraseñas: entra solo y borra el código de la barra de direcciones.
 */
@Component({
  selector: 'app-ingresar',
  imports: [TrPipe, FormsModule, RouterLink],
  templateUrl: './ingresar.html',
  styleUrl: './ingresar.scss',
})
export class Ingresar {
  protected readonly actual = inject(NegocioActual);
  private readonly auth = inject(Autenticacion);
  private readonly repo = inject(Repositorio);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  private readonly slug = slugDeRuta(this.ruta);
  protected readonly inicio = baseDe(this.slug) || '/';

  protected readonly email = signal('');
  protected readonly clave = signal('');
  protected readonly verClave = signal(false);
  protected readonly ocupado = signal(false);
  protected readonly error = signal('');

  constructor() {
    const titulo = inject(Title);
    void this.actual.cargar(this.slug).then(() => titulo.setTitle(`${tr('Panel')} · ${this.actual.nombre()}`));
    if (this.ruta.snapshot.queryParamMap.get('motivo') === 'sin-permiso') {
      this.error.set(tr('Esa cuenta no administra este negocio. Entrá con la cuenta del dueño.'));
    }
    void this.arrancar();
  }

  /** Al abrir: primero el link de acceso directo; si no hay, la sesión ya iniciada. */
  private async arrancar(): Promise<void> {
    const acceso = /[#&]acceso=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (acceso) {
      // Se saca el código de la barra de direcciones antes de hacer nada más,
      // para que no quede en el historial ni se copie sin querer.
      history.replaceState(null, '', location.pathname + location.search);
      const datos = deBase64Url(acceso[1]);
      const corte = datos?.indexOf('\n') ?? -1;
      if (!datos || corte < 1) {
        this.error.set(tr('Ese link de acceso no sirve. Pedí uno nuevo o entrá con tu email y contraseña.'));
        return;
      }
      await this.entrar(datos.slice(0, corte), datos.slice(corte + 1), true);
      return;
    }
    // Ya había una sesión: si es el dueño, pasa directo al panel.
    await this.auth.listo();
    if (this.auth.usuario() && !this.error()) await this.pasarAlPanel(false);
  }

  /** Botón "Entrar". */
  async enviar(): Promise<void> {
    if (!this.email().trim() || !this.clave()) {
      this.error.set(tr('Completá tu email y tu contraseña.'));
      return;
    }
    await this.entrar(this.email(), this.clave(), false);
  }

  private async entrar(email: string, clave: string, porLink: boolean): Promise<void> {
    this.ocupado.set(true);
    this.error.set('');
    try {
      await this.auth.ingresar(email, clave);
      await this.pasarAlPanel(true);
    } catch (e) {
      this.error.set(
        porLink
          ? tr('El link de acceso ya no sirve (puede que se haya cambiado la contraseña). Pedí uno nuevo.')
          : e instanceof Error ? e.message : tr('No se pudo ingresar.'),
      );
    } finally {
      this.ocupado.set(false);
    }
  }

  /** Entra al panel solo si esa cuenta es dueña de ESTE negocio. */
  private async pasarAlPanel(avisar: boolean): Promise<void> {
    const completo = await this.actual.cargar(this.slug);
    if (!completo) {
      this.error.set(tr('No encontramos este negocio.'));
      return;
    }
    if (await this.repo.esAdmin(completo.negocio.id)) {
      await this.router.navigateByUrl(`${baseDe(this.slug)}/admin`);
    } else if (avisar) {
      this.error.set(tr('Esa cuenta no administra este negocio. Entrá con la cuenta del dueño.'));
    }
  }
}
