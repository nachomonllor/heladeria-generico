import { Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { TableroProgramador, TipoRegistro } from '../nucleo/modelos';
import { baseDe } from '../nucleo/negocio-actual';
import { Autenticacion, Repositorio } from '../nucleo/repositorio';
import { descargarArchivo, formatearMomento } from '../nucleo/utilidades';
import { Actividad } from './actividad/actividad';
import { armarEntrega } from './entrega';
import { NOMBRES } from './nombres';

/**
 * Pantalla del programador: cómo se usa cada página y qué falló.
 * Muestra cantidades, nunca datos de los clientes. El permiso lo controla la
 * base (función tablero_programador): un dueño que entre acá no ve nada.
 */
@Component({
  selector: 'app-programador',
  imports: [RouterLink, Actividad],
  templateUrl: './programador.html',
  styleUrl: './programador.scss',
})
export class Programador {
  private readonly repo = inject(Repositorio);
  private readonly auth = inject(Autenticacion);

  protected readonly periodos = [7, 30, 90];
  protected readonly dias = signal(30);
  protected readonly estado = signal<'cargando' | 'sin-sesion' | 'sin-permiso' | 'listo'>('cargando');
  protected readonly datos = signal<TableroProgramador | null>(null);
  protected readonly soloFallas = signal(false);
  /** Slug del negocio que se está descargando. */
  protected readonly descargando = signal('');
  protected readonly avisoEntrega = signal('');

  protected readonly momento = formatearMomento;
  protected readonly nombres = NOMBRES;
  protected readonly baseDe = baseDe;

  protected readonly anotaciones = computed(() => {
    const todas = this.datos()?.registro ?? [];
    return this.soloFallas() ? todas.filter((r) => this.esFalla(r.tipo)) : todas;
  });

  constructor() {
    inject(Title).setTitle('Programador');
    void this.cargar(30);
  }

  async cargar(dias: number): Promise<void> {
    this.dias.set(dias);
    await this.auth.listo();
    if (!this.auth.usuario()) {
      this.estado.set('sin-sesion');
      return;
    }
    try {
      this.datos.set(await this.repo.tablero(environment.rubro, dias));
      this.estado.set('listo');
    } catch {
      this.datos.set(null);
      this.estado.set('sin-permiso');
    }
  }

  /** Baja un .zip con las fotos, el menú, los pedidos y los datos de una heladería. */
  async descargarTodo(slug: string): Promise<void> {
    if (this.descargando()) return;
    this.descargando.set(slug);
    this.avisoEntrega.set('Juntando los datos…');
    try {
      const entrega = await armarEntrega(await this.repo.exportarNegocio(slug), (texto) => this.avisoEntrega.set(texto));
      descargarArchivo(entrega.nombre, entrega.contenido as Uint8Array<ArrayBuffer>, 'application/zip');
      const megas = (entrega.contenido.length / 1048576).toLocaleString('es-AR', { maximumFractionDigits: 1 });
      const faltan = entrega.faltantes.length;
      this.avisoEntrega.set(
        `Listo: ${entrega.nombre} (${entrega.fotos} fotos, ${megas} MB).` +
          (faltan ? ` Faltó ${faltan} ${faltan === 1 ? 'foto' : 'fotos'}: están anotadas en LEEME.txt.` : ''),
      );
    } catch (e) {
      this.avisoEntrega.set(e instanceof Error ? e.message : 'No se pudo descargar.');
    } finally {
      this.descargando.set('');
    }
  }

  protected esFalla(tipo: TipoRegistro): boolean {
    return tipo === 'error' || tipo === 'pedido_fallido';
  }
}
