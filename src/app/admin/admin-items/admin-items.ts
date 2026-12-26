import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Figura } from '../../compartido/figura/figura';
import { PrecioPipe } from '../../compartido/precio.pipe';
import { Avisos } from '../../nucleo/avisos';
import { achicarImagen } from '../../nucleo/imagenes';
import { alcanzaPara, avisoDeStock, etiquetaDe, noQueda, porPeso } from '../../nucleo/gustos';
import { Clase, Item } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Repositorio } from '../../nucleo/repositorio';
import { SECCIONES } from '../secciones';

const sinAcentos = (texto: string) => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * Una de las tres listas del dueño (gustos, tamaños u otros productos), según la ruta.
 * Desde acá se les pone la foto, se ordenan (flechas), se destacan, se ocultan y se mandan a la
 * papelera. La papelera permite restaurar: nunca se borra nada de la base.
 */
@Component({
  selector: 'app-admin-items',
  imports: [TrPipe, NgTemplateOutlet, RouterLink, Figura, PrecioPipe],
  templateUrl: './admin-items.html',
  styleUrl: './admin-items.scss',
})
export class AdminItems {
  protected readonly actual = inject(NegocioActual);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);

  protected readonly seccion = SECCIONES[(inject(ActivatedRoute).snapshot.data['clase'] as Clase | undefined) ?? 'producto'];
  /** Todo el menú, también lo de las otras listas (los gustos necesitan los tamaños). */
  private readonly menu = signal<Item[]>([]);
  private readonly todos = computed(() => this.menu().filter((i) => i.clase === this.seccion.clase));
  /** En gustos: 'todos', 'poco' o 'terminado'. */
  protected readonly busqueda = signal('');
  protected readonly filtro = signal<'todos' | 'poco' | 'terminado'>('todos');
  protected readonly cargando = signal(true);
  protected readonly verPapelera = signal(false);
  /** Id del ítem al que se le está subiendo la foto. */
  protected readonly subiendo = signal('');

  protected readonly activos = computed(() => this.todos().filter((i) => !i.borrado_en));
  protected readonly visibles = computed(() => {
    const f = this.filtro();
    const texto = sinAcentos(this.busqueda().trim());
    return this.activos().filter(
      (i) => (f === 'todos' || (f === 'terminado' ? this.terminado(i) : this.poco(i))) && (!texto || sinAcentos(`${i.nombre} ${tr(i.nombre)}`).includes(texto)),
    );
  });
  /** Las flechas mueven dentro de la lista completa: con un filtro puesto confundirían. */
  protected readonly sinFiltro = computed(() => this.filtro() === 'todos' && !this.busqueda().trim());
  protected readonly cuantosPoco = computed(() => this.activos().filter((i) => this.poco(i)).length);
  protected readonly cuantosTerminados = computed(() => this.activos().filter((i) => this.terminado(i)).length);

  private readonly tamanos = computed(() => porPeso(this.menu().filter((i) => i.clase === 'tamano' && !i.borrado_en && i.activo)));
  /** Los botones de cuánto queda: hay, se terminó, o hasta qué tamaño alcanza (el más grande es lo mismo que "hay"). */
  protected readonly niveles = computed(() => [
    { valor: null as number | null, texto: tr('Hay') },
    { valor: 0 as number | null, texto: tr('Se terminó') },
    ...this.tamanos().slice(0, -1).reverse().map((t) => ({ valor: t.gramos, texto: tr('Hasta {x}', { x: etiquetaDe(t) }) })),
  ]);
  protected readonly papelera = computed(() => this.todos().filter((i) => i.borrado_en));

  constructor() {
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    const n = this.actual.negocio();
    if (!n) return;
    try {
      this.menu.set(await this.repo.listarItemsAdmin(n.id));
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.cargando.set(false);
    }
  }

  /** Cambia un ítem en la base y en la lista de la pantalla. */
  private async cambiar(item: Item, cambios: Partial<Item>, mensaje: string): Promise<void> {
    try {
      await this.repo.actualizarItem(item.id, cambios);
      this.menu.update((lista) => lista.map((i) => (i.id === item.id ? { ...i, ...cambios } : i)));
      this.avisos.bien(mensaje);
    } catch (e) {
      this.avisos.error(e);
    }
  }

  /** Foto directo desde la lista: se achica, se sube y queda guardada, sin entrar a la ficha. */
  async ponerFoto(item: Item, evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo || this.subiendo()) return;
    this.subiendo.set(item.id);
    try {
      const lista = await achicarImagen(archivo);
      const foto_url = await this.repo.subirImagen(item.negocio_id, lista.blob, 'items');
      await this.cambiar(item, { foto_url }, tr('Foto de {x} guardada. Ya se ve en tu página.', { x: tr(item.nombre) }));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo subir la foto.'));
    } finally {
      this.subiendo.set('');
    }
  }

  private terminado(item: Item): boolean {
    return noQueda(item, this.tamanos());
  }

  private poco(item: Item): boolean {
    return !this.terminado(item) && avisoDeStock(item, this.tamanos()) !== '';
  }

  /** Qué botón corresponde a lo que está guardado, aunque después haya cambiado un tamaño. */
  protected nivelDe(item: Item): number | null {
    if (this.terminado(item)) return 0;
    if (!this.poco(item)) return null;
    const entran = this.tamanos().filter((t) => alcanzaPara(item, t));
    return entran[entran.length - 1].gramos;
  }

  /** Un toque: cuánto queda de este gusto. */
  ponerStock(item: Item, valor: number | null): Promise<void> {
    const nivel = this.niveles().find((n) => n.valor === valor);
    const x = tr(item.nombre);
    const mensaje = valor === null ? tr('{x}: hay.', { x }) : valor === 0 ? tr('{x}: se terminó. Ya no se puede pedir.', { x }) : `${x}: ${nivel?.texto.toLowerCase()}.`;
    return this.cambiar(item, { alcanza_gramos: valor }, mensaje);
  }

  protected detalle(item: Item): string {
    if (item.clase !== 'tamano') return tr(item.categoria);
    return `${etiquetaDe(item)} · ${tr(item.max_gustos === 1 ? '1 gusto' : 'hasta {n} gustos', { n: item.max_gustos ?? 0 })}`;
  }

  alternarVisible(item: Item): Promise<void> {
    return this.cambiar(item, { activo: !item.activo }, tr(item.activo ? 'Quedó oculto: ya no se ve en tu página.' : 'Ya se ve en tu página.'));
  }

  alternarDestacado(item: Item): Promise<void> {
    return this.cambiar(item, { destacado: !item.destacado }, tr(item.destacado ? 'Ya no está destacado.' : 'Destacado: aparece primero en el inicio.'));
  }

  mandarAPapelera(item: Item): Promise<void> {
    return this.cambiar(item, { borrado_en: new Date().toISOString() }, tr('Se mandó a la papelera. Lo podés restaurar cuando quieras.'));
  }

  restaurar(item: Item): Promise<void> {
    return this.cambiar(item, { borrado_en: null }, tr('Restaurado: volvió a la lista.'));
  }

  /** Flechas subir/bajar: intercambia el lugar con el vecino y guarda el nuevo orden. */
  async mover(item: Item, hacia: -1 | 1): Promise<void> {
    const lista = [...this.activos()];
    const desde = lista.findIndex((i) => i.id === item.id);
    const hasta = desde + hacia;
    if (desde < 0 || hasta < 0 || hasta >= lista.length) return;
    [lista[desde], lista[hasta]] = [lista[hasta], lista[desde]];

    // Se renumera de 10 en 10 y solo se guardan los que cambiaron de número.
    const cambios = lista.map((i, indice) => ({ item: i, orden: (indice + 1) * 10 })).filter((c) => c.item.orden !== c.orden);
    const ordenNuevo = new Map(lista.map((i, indice) => [i.id, (indice + 1) * 10]));
    const anterior = this.menu();
    this.menu.set(
      [...anterior].map((i) => ({ ...i, orden: ordenNuevo.get(i.id) ?? i.orden })).sort((a, b) => a.orden - b.orden),
    );
    try {
      await Promise.all(cambios.map((c) => this.repo.actualizarItem(c.item.id, { orden: c.orden })));
    } catch (e) {
      this.menu.set(anterior);
      this.avisos.error(e);
    }
  }
}
