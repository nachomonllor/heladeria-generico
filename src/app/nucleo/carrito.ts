import { Injectable, computed, signal } from '@angular/core';
import { tr } from '../idiomas/idioma';
import { alcanzaPara, seTermino } from './gustos';
import { Item } from './modelos';

/** Un pote armado: un tamaño con sus gustos. */
export interface Pote {
  /** Tamaño y gustos juntos: dos potes iguales comparten la clave y se suman. */
  clave: string;
  tamanoId: string;
  tamano: string;
  gustos: { id: string; nombre: string }[];
  cantidad: number;
}

/** Lo que la persona va eligiendo antes de mandar el pedido (solo en memoria). */
@Injectable({ providedIn: 'root' })
export class Carrito {
  private negocioId = '';
  /** Productos sueltos: id del ítem -> cantidad. */
  readonly cantidades = signal<Record<string, number>>({});
  readonly potes = signal<Pote[]>([]);
  /** Cantidad total de unidades elegidas. */
  readonly unidades = computed(
    () => Object.values(this.cantidades()).reduce((a, b) => a + b, 0) + this.potes().reduce((a, p) => a + p.cantidad, 0),
  );

  /** Lo que ya escribió en el formulario. */
  readonly datos = {
    nombre: signal(''), telefono: signal(''), fecha: signal(''), hora: signal(''),
    modalidad: signal<'retiro' | 'envio'>('retiro'), direccion: signal(''), notas: signal(''),
  };

  /** Cada negocio tiene su propio carrito: al cambiar de negocio se vacía. */
  usar(negocioId: string): void {
    if (this.negocioId !== negocioId) {
      this.negocioId = negocioId;
      this.vaciar();
    }
  }

  cantidad(itemId: string): number {
    return this.cantidades()[itemId] ?? 0;
  }

  /** Suma o resta unidades de un producto (nunca baja de cero). */
  sumar(itemId: string, cuanto: number): void {
    const nuevo = { ...this.cantidades() };
    const total = Math.max(0, Math.min(99, (nuevo[itemId] ?? 0) + cuanto));
    if (total === 0) delete nuevo[itemId];
    else nuevo[itemId] = total;
    this.cantidades.set(nuevo);
  }

  agregarPote(tamano: Item, gustos: Item[]): void {
    const clave = [tamano.id, ...gustos.map((g) => g.id).sort()].join('|');
    if (this.potes().some((p) => p.clave === clave)) {
      this.sumarPote(clave, 1);
      return;
    }
    const pote: Pote = { clave, tamanoId: tamano.id, tamano: tamano.nombre, gustos: gustos.map(({ id, nombre }) => ({ id, nombre })), cantidad: 1 };
    this.potes.update((lista) => [...lista, pote]);
  }

  /** Suma o resta potes iguales; en cero, se saca del pedido. */
  sumarPote(clave: string, cuanto: number): void {
    this.potes.update((lista) =>
      lista.map((p) => (p.clave === clave ? { ...p, cantidad: Math.min(99, p.cantidad + cuanto) } : p)).filter((p) => p.cantidad > 0),
    );
  }

  /**
   * Por qué un pote ya no se puede pedir ('' si está bien). Entre que se arma y se
   * manda el pedido, el dueño puede haber avisado que se terminó un gusto.
   */
  problema(pote: Pote, items: Item[]): string {
    const tamano = items.find((i) => i.id === pote.tamanoId);
    if (!tamano) return tr('Ya no hay “{x}”. Sacalo y armá otro.', { x: tr(pote.tamano) });
    for (const { id, nombre } of pote.gustos) {
      const gusto = items.find((i) => i.id === id);
      if (!gusto || seTermino(gusto)) return tr('Se terminó {x}. Sacá este pote y armá otro.', { x: tr(nombre) });
      if (!alcanzaPara(gusto, tamano)) return tr('{x} no alcanza para {y}. Sacá este pote y armá otro.', { x: tr(nombre), y: tr(tamano.nombre).toLowerCase() });
    }
    return '';
  }

  vaciar(): void {
    this.cantidades.set({});
    this.potes.set([]);
    const d = this.datos;
    for (const campo of [d.nombre, d.telefono, d.fecha, d.hora, d.direccion, d.notas]) campo.set('');
    d.modalidad.set('retiro');
  }
}
