import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Avisos } from '../../nucleo/avisos';
import { ponerFavicon } from '../../nucleo/favicon';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Registro } from '../../nucleo/registro';
import { Autenticacion } from '../../nucleo/repositorio';
import { mayuscula } from '../../nucleo/utilidades';
import { SECCIONES } from '../secciones';

/**
 * Marco del panel del dueño: barra de arriba, menú y avisos.
 * Usa siempre su paleta clara (clase .panel en src/estilos/_panel.scss).
 */
@Component({
  selector: 'app-panel',
  imports: [TrPipe, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './panel.html',
  styleUrl: './panel.scss',
})
export class Panel {
  protected readonly actual = inject(NegocioActual);
  protected readonly avisos = inject(Avisos);
  private readonly auth = inject(Autenticacion);
  private readonly router = inject(Router);
  private readonly titulo = inject(Title);
  private readonly registro = inject(Registro);

  protected readonly mayuscula = mayuscula;
  protected readonly secciones = [SECCIONES.gusto, SECCIONES.tamano, SECCIONES.producto];

  constructor() {
    effect(() => {
      const n = this.actual.negocio();
      if (!n) return;
      this.titulo.setTitle(`${tr('Panel')} · ${this.actual.nombre()}`);
      ponerFavicon(n);
      this.registro.anotar('entro_panel');
    });
  }

  async salir(): Promise<void> {
    const destino = this.actual.enlace();
    await this.auth.salir();
    await this.router.navigateByUrl(destino);
  }
}
