import { Component, computed, inject, signal } from '@angular/core';
import { Avisos } from '../../nucleo/avisos';
import { Resumen } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Repositorio } from '../../nucleo/repositorio';
import { copiarTexto, formatearCantidad, formatearDia, mayuscula } from '../../nucleo/utilidades';

interface Barra {
  dia: string;
  etiqueta: string;
  cantidad: number;
  /** Alto de la barra, de 0 a 100. */
  alto: number;
}

/**
 * Resumen de visitas y pedidos de los últimos 7, 15 o 30 días.
 * Todas las cuentas las hace una función en Supabase (resumen), que además
 * verifica que quien pregunta sea el dueño. Acá solo se dibuja.
 */
@Component({
  selector: 'app-admin-resumen',
  templateUrl: './admin-resumen.html',
  styleUrl: './admin-resumen.scss',
})
export class AdminResumen {
  protected readonly actual = inject(NegocioActual);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);

  protected readonly periodos = [7, 15, 30];
  protected readonly dias = signal(7);
  protected readonly datos = signal<Resumen | null>(null);
  protected readonly cargando = signal(true);

  protected readonly cantidad = formatearCantidad;
  protected readonly mayuscula = mayuscula;

  protected readonly barrasVisitas = computed(() => this.barras(this.datos()?.visitas_por_dia ?? []));
  protected readonly barrasPedidos = computed(() => this.barras(this.datos()?.pedidos_por_dia ?? []));
  /** Lista con barra horizontal: de dónde llegan. */
  protected readonly origenes = computed(() => this.conPorcentaje((this.datos()?.origenes ?? []).map((o) => ({ nombre: o.origen, cantidad: o.cantidad }))));
  protected readonly paginas = computed(() =>
    this.conPorcentaje((this.datos()?.paginas ?? []).map((p) => ({ nombre: this.nombrePagina(p.ruta), cantidad: p.cantidad }))),
  );
  protected readonly masPedidos = computed(() =>
    this.conPorcentaje((this.datos()?.mas_pedidos ?? []).map((m) => ({ nombre: m.nombre, cantidad: m.cantidad }))),
  );

  protected readonly gustosMasPedidos = computed(() => this.conPorcentaje(this.datos()?.gustos_mas_pedidos ?? []));

  constructor() {
    void this.cargar(7);
  }

  async cargar(dias: number): Promise<void> {
    const n = this.actual.negocio();
    if (!n) return;
    this.dias.set(dias);
    this.cargando.set(true);
    try {
      this.datos.set(await this.repo.resumen(n.id, dias));
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.cargando.set(false);
    }
  }

  private barras(serie: { dia: string; cantidad: number }[]): Barra[] {
    const maximo = Math.max(1, ...serie.map((s) => s.cantidad));
    return serie.map((s) => ({
      dia: s.dia,
      etiqueta: formatearDia(s.dia, true),
      cantidad: s.cantidad,
      alto: Math.round((s.cantidad / maximo) * 100),
    }));
  }

  private conPorcentaje(lista: { nombre: string; cantidad: number }[]): { nombre: string; cantidad: number; ancho: number }[] {
    const maximo = Math.max(1, ...lista.map((l) => l.cantidad));
    return lista.map((l) => ({ ...l, ancho: Math.round((l.cantidad / maximo) * 100) }));
  }

  /** '/catalogo' -> 'Productos', '/' -> 'Inicio'... */
  private nombrePagina(ruta: string): string {
    const t = this.actual.textos();
    const nombres: Record<string, string> = { '/': 'Inicio', '/catalogo': t.menu_items, '/pedir': t.menu_formulario, '/contacto': 'Contacto' };
    return nombres[ruta] ?? ruta;
  }

  /** Texto del resumen, pensado para pegar en WhatsApp. */
  protected textoResumen(): string {
    const d = this.datos();
    const n = this.actual.negocio();
    const t = this.actual.textos();
    if (!d || !n) return '';
    const lista = (items: { nombre: string; cantidad: number }[]) =>
      items.length ? items.slice(0, 5).map((i) => `${i.nombre} (${formatearCantidad(i.cantidad)})`).join(', ') : 'sin datos';
    return [
      `*Resumen de ${n.nombre}*`,
      `Últimos ${d.dias} días (del ${formatearDia(d.desde, true)} al ${formatearDia(d.hasta, true)})`,
      '',
      `Visitas: ${d.visitas_total} (${d.visitas_celular} desde el celular)`,
      `De dónde llegan: ${lista(this.origenes())}`,
      `Páginas más vistas: ${lista(this.paginas())}`,
      '',
      `${mayuscula(t.solicitud_plural)}: ${d.pedidos_total} (${d.pedidos_pendientes} pendientes)`,
      `Gustos más pedidos: ${lista(this.gustosMasPedidos())}`,
      `Lo más pedido: ${lista(this.masPedidos())}`,
      `De cada 100 visitas, ${formatearCantidad(d.tasa)} terminaron en ${t.solicitud_singular}.`,
    ].join('\n');
  }

  async copiar(): Promise<void> {
    if (await copiarTexto(this.textoResumen())) this.avisos.bien('Resumen copiado. Pegalo en WhatsApp.');
    else this.avisos.error(null, 'No se pudo copiar. Probá de nuevo.');
  }
}
