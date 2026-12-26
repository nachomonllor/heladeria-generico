import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, inject, signal } from '@angular/core';
import { PrecioPipe } from '../../compartido/precio.pipe';
import { Avisos } from '../../nucleo/avisos';
import { Pedido, Resumen } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Repositorio } from '../../nucleo/repositorio';
import {
  enlaceWhatsapp, formatearCantidad, formatearDia, formatearMomento, mayuscula, soloDigitos, textoRenglon,
} from '../../nucleo/utilidades';

/**
 * Pedidos de los clientes, con su estado, y lo que hay que preparar para mañana.
 * Arriba de todo: qué hay que preparar para mañana.
 * Nada se borra: "Borrar" manda a la papelera y se puede restaurar.
 */
@Component({
  selector: 'app-admin-pedidos',
  imports: [TrPipe, PrecioPipe],
  templateUrl: './admin-pedidos.html',
  styleUrl: './admin-pedidos.scss',
})
export class AdminPedidos {
  protected readonly actual = inject(NegocioActual);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);

  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly resumen = signal<Resumen | null>(null);
  protected readonly cargando = signal(true);
  /** 'todos', 'papelera' o el id de un estado. */
  protected readonly filtro = signal('todos');

  protected readonly estados = computed(() => this.actual.modulo()?.estados ?? []);
  protected readonly enPapelera = computed(() => this.pedidos().filter((p) => p.borrado_en).length);
  protected readonly visibles = computed(() => {
    const f = this.filtro();
    if (f === 'papelera') return this.pedidos().filter((p) => p.borrado_en);
    return this.pedidos().filter((p) => !p.borrado_en && (f === 'todos' || p.estado === f));
  });

  protected readonly dia = formatearDia;
  protected readonly momento = formatearMomento;
  protected readonly cantidad = formatearCantidad;
  protected readonly renglon = textoRenglon;
  protected readonly mayuscula = mayuscula;

  constructor() {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    const n = this.actual.negocio();
    if (!n) return;
    try {
      const [pedidos, resumen] = await Promise.all([this.repo.listarPedidos(n.id), this.repo.resumen(n.id, 7).catch(() => null)]);
      this.pedidos.set(pedidos);
      this.resumen.set(resumen);
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.cargando.set(false);
    }
  }

  /** Cuántos hay en cada estado (para los filtros). */
  protected cuantos(estado: string): number {
    return this.pedidos().filter((p) => !p.borrado_en && p.estado === estado).length;
  }

  protected nombreEstado(id: string): string {
    return this.estados().find((e) => e.id === id)?.nombre ?? id;
  }

  /** WhatsApp del cliente. En Argentina se completa el 549 si lo escribió sin código de país. */
  protected whatsappDe(p: Pedido): string {
    let numero = soloDigitos(p.telefono).replace(/^0+/, '');
    const negocio = soloDigitos(this.actual.negocio()?.whatsapp ?? '');
    if (negocio.startsWith('54') && !numero.startsWith('54')) numero = `549${numero}`;
    return enlaceWhatsapp(numero, tr('¡Hola {x}! Te escribo por tu pedido.', { x: p.nombre }));
  }

  async cambiarEstado(p: Pedido, estado: string): Promise<void> {
    await this.guardar(p, { estado }, tr('Quedó como “{x}”.', { x: tr(this.nombreEstado(estado)) }));
  }

  async mandarAPapelera(p: Pedido): Promise<void> {
    await this.guardar(p, { borrado_en: new Date().toISOString() }, tr('Se mandó a la papelera. Lo podés restaurar cuando quieras.'));
  }

  async restaurar(p: Pedido): Promise<void> {
    await this.guardar(p, { borrado_en: null }, tr('Restaurado.'));
  }

  private async guardar(p: Pedido, cambios: Partial<Pick<Pedido, 'estado' | 'borrado_en'>>, mensaje: string): Promise<void> {
    try {
      await this.repo.actualizarPedido(p.id, cambios);
      this.pedidos.update((lista) => lista.map((x) => (x.id === p.id ? { ...x, ...cambios } : x)));
      this.avisos.bien(mensaje);
      // El resumen de mañana puede haber cambiado.
      const n = this.actual.negocio();
      if (n) this.resumen.set(await this.repo.resumen(n.id, 7).catch(() => this.resumen()));
    } catch (e) {
      this.avisos.error(e);
    }
  }
}
