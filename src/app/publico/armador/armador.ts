import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PrecioPipe } from '../../compartido/precio.pipe';
import { Carrito } from '../../nucleo/carrito';
import { alcanzaPara, avisoDeStock, noQueda, seTermino } from '../../nucleo/gustos';
import { Item } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';

interface Opcion {
  item: Item;
  elegido: boolean;
  /** Por qué no se puede tocar ('' = se puede). */
  motivo: string;
  /** Dato que se muestra aunque se pueda elegir ("Queda poco"). */
  aviso: string;
}

/**
 * Armar un pote: tamaño y gustos por separado, en el orden que se quiera.
 * Lo que no combina se apaga y dice por qué; nunca se saca solo algo ya elegido.
 */
@Component({
  selector: 'app-armador',
  imports: [TrPipe, PrecioPipe],
  templateUrl: './armador.html',
  styleUrl: './armador.scss',
})
export class Armador {
  protected readonly actual = inject(NegocioActual);
  protected readonly carrito = inject(Carrito);
  private readonly consulta = inject(ActivatedRoute).snapshot.queryParamMap;

  /** Desde el inicio se puede llegar con un tamaño ya elegido (?tamano=...). */
  private readonly tamanoId = signal(this.consulta.get('tamano') ?? '');
  private readonly gustosIds = signal<string[]>([]);

  protected readonly tamano = computed(() => this.actual.tamanos().find((t) => t.id === this.tamanoId()) ?? null);
  /** En el orden en que se tocaron. */
  protected readonly gustos = computed(() =>
    this.gustosIds().map((id) => this.actual.gustos().find((g) => g.id === id)).filter((g): g is Item => !!g && !seTermino(g)),
  );
  /** "Agregado al pedido": se borra apenas se toca otra cosa. */
  protected readonly agregado = linkedSignal<unknown, string>({ source: () => [this.tamanoId(), this.gustosIds()], computation: () => '' });

  protected readonly opcionesTamano = computed<Opcion[]>(() =>
    this.actual.tamanos().map((item) => {
      const elegido = item.id === this.tamanoId();
      const falta = this.gustos().find((g) => !alcanzaPara(g, item));
      const motivo = elegido ? '' : falta ? tr('{x} no alcanza', { x: tr(falta.nombre) }) : this.gustos().length > (item.max_gustos ?? 0) ? tr('Elegiste más gustos') : '';
      return { item, elegido, motivo, aviso: '' };
    }),
  );

  protected readonly categorias = computed(() => {
    const tamano = this.tamano();
    const lleno = !!tamano && this.gustos().length >= (tamano.max_gustos ?? 0);
    const tope = Math.max(0, ...this.actual.tamanos().map((t) => t.max_gustos ?? 0));
    const grupos: { nombre: string; opciones: Opcion[] }[] = [];
    for (const item of this.actual.gustos()) {
      const elegido = this.gustos().some((g) => g.id === item.id);
      const aviso = avisoDeStock(item, this.actual.tamanos());
      const motivo = noQueda(item, this.actual.tamanos()) ? aviso
        : elegido ? ''
        : tamano && !alcanzaPara(item, tamano) ? aviso
        : lleno || (!tamano && this.gustos().length >= tope) ? 'lleno'
        : '';
      let grupo = grupos.find((g) => g.nombre === item.categoria);
      if (!grupo) grupos.push((grupo = { nombre: item.categoria, opciones: [] }));
      grupo.opciones.push({ item, elegido, motivo, aviso });
    }
    return grupos;
  });

  /** Cuántos gustos van y cuántos entran. */
  protected readonly cuenta = computed(() => {
    const t = this.tamano();
    const van = this.gustos().length;
    if (!t) return van ? tr('Llevás {n}.', { n: van }) : tr('Cuántos entran depende del tamaño.');
    const max = t.max_gustos ?? 0;
    if (van >= max) return max === 1 ? tr('Ya elegiste el gusto. Para cambiarlo, tocalo de nuevo.') : tr('Ya elegiste los {n}. Para cambiar uno, tocalo de nuevo.', { n: max });
    return tr('{x}: hasta {max}. Llevás {n}.', { x: tr(t.nombre), max, n: van });
  });

  protected readonly nombresGustos = computed(() => this.gustos().map((g) => tr(g.nombre)).join(', '));
  protected readonly falta = computed(() => (!this.tamano() ? tr('Falta elegir el tamaño.') : !this.gustos().length ? tr('Falta elegir los gustos.') : ''));

  protected tocarTamano(o: Opcion): void {
    if (!o.motivo) this.tamanoId.set(o.elegido ? '' : o.item.id);
  }

  protected tocarGusto(o: Opcion): void {
    if (o.motivo) return;
    const van = this.gustos().map((g) => g.id);
    this.gustosIds.set(o.elegido ? van.filter((id) => id !== o.item.id) : [...van, o.item.id]);
  }

  protected agregar(): void {
    const tamano = this.tamano();
    if (!tamano || this.falta()) return;
    this.carrito.agregarPote(tamano, this.gustos());
    const texto = tr('Agregado: {x} de {y}.', { x: tr(tamano.nombre).toLowerCase(), y: this.nombresGustos() });
    this.tamanoId.set('');
    this.gustosIds.set([]);
    this.agregado.set(texto);
  }
}
