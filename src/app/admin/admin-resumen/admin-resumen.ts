import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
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
  imports: [TrPipe],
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
    const nombres: Record<string, string> = { '/': tr('Inicio'), '/catalogo': t.menu_items, '/pedir': t.menu_formulario, '/contacto': tr('Contacto') };
    return nombres[ruta] ?? ruta;
  }

  /** Texto del resumen, pensado para pegar en WhatsApp. */
  protected textoResumen(): string {
    const d = this.datos();
    if (!d || !this.actual.negocio()) return '';
    const lista = (items: { nombre: string; cantidad: number }[]) =>
      items.length ? items.slice(0, 5).map((i) => `${tr(i.nombre)} (${formatearCantidad(i.cantidad)})`).join(', ') : tr('sin datos');
    return [
      `*${tr('Resumen de {x}', { x: this.actual.nombre() })}*`,
      tr('Últimos {n} días (del {desde} al {hasta})', { n: d.dias, desde: formatearDia(d.desde, true), hasta: formatearDia(d.hasta, true) }),
      '',
      tr('Visitas: {n} ({c} desde el celular)', { n: d.visitas_total, c: d.visitas_celular }),
      `${tr('De dónde llegan')}: ${lista(this.origenes())}`,
      `${tr('Páginas más vistas')}: ${lista(this.paginas())}`,
      '',
      tr('Pedidos: {n} ({c} pendientes)', { n: d.pedidos_total, c: d.pedidos_pendientes }),
      `${tr('Gustos más pedidos')}: ${lista(this.gustosMasPedidos())}`,
      `${tr('Lo más pedido')}: ${lista(this.masPedidos())}`,
      tr('De cada 100 visitas, {n} terminaron en pedido.', { n: formatearCantidad(d.tasa) }),
    ].join('\n');
  }

  async copiar(): Promise<void> {
    if (await copiarTexto(this.textoResumen())) this.avisos.bien(tr('Resumen copiado. Pegalo en WhatsApp.'));
    else this.avisos.error(null, tr('No se pudo copiar. Probá de nuevo.'));
  }
}
