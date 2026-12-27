import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PrecioPipe } from '../../compartido/precio.pipe';
import { Carrito } from '../../nucleo/carrito';
import { NuevoPedido, RenglonPedido } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Registro } from '../../nucleo/registro';
import { Repositorio } from '../../nucleo/repositorio';
import {
  enlaceWhatsapp, formatearDia, formatearPrecio, hoy, soloDigitos, textoRenglon, totalDe,
} from '../../nucleo/utilidades';

/**
 * Formulario del pedido.
 *
 * ORDEN IMPORTANTE: PRIMERO guarda en Supabase y DESPUÉS abre WhatsApp con el
 * mensaje armado. Así el dueño lo ve en su panel aunque la persona no llegue
 * a mandar el mensaje.
 */
@Component({
  selector: 'app-pagina-pedir',
  imports: [TrPipe, FormsModule, RouterLink, PrecioPipe],
  templateUrl: './pagina-pedir.html',
  styleUrl: './pagina-pedir.scss',
})
export class PaginaPedir {
  protected readonly actual = inject(NegocioActual);
  protected readonly carrito = inject(Carrito);
  private readonly repo = inject(Repositorio);
  private readonly registro = inject(Registro);

  // Campos del formulario. Viven en el carrito: si vuelve al menú a sumar algo, no los pierde.
  protected readonly nombre = this.carrito.datos.nombre;
  protected readonly telefono = this.carrito.datos.telefono;
  protected readonly fecha = this.carrito.datos.fecha;
  protected readonly hora = this.carrito.datos.hora;
  protected readonly modalidad = this.carrito.datos.modalidad;
  protected readonly direccion = this.carrito.datos.direccion;
  protected readonly notas = this.carrito.datos.notas;
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  /** true después del primer intento: recién ahí se marcan los campos que faltan. */
  protected readonly intento = signal(false);
  /** Cuando se guardó: link de WhatsApp para abrirlo a mano si el navegador lo bloqueó. */
  protected readonly enviado = signal<{ whatsapp: string } | null>(null);

  protected readonly hoy = hoy();
  private fechaPuesta = false;

  /** Los potes armados, con lo que haya cambiado desde que se eligieron. */
  protected readonly potes = computed(() => {
    const items = this.actual.items();
    return this.carrito.potes().map((pote) => ({
      pote,
      tamano: items.find((i) => i.id === pote.tamanoId) ?? null,
      gustos: pote.gustos.map((g) => tr(g.nombre)).join(', '),
      problema: this.carrito.problema(pote, items),
    }));
  });

  /** Renglones del pedido: lo que hay en el carrito. */
  protected readonly renglones = computed<RenglonPedido[]>(() => {
    const cantidades = this.carrito.cantidades();
    const potes = this.potes().map(({ pote, tamano }): RenglonPedido => ({
      item_id: pote.tamanoId, nombre: pote.tamano, cantidad: pote.cantidad,
      precio: tamano?.precio ?? null, unidad: tamano?.unidad ?? '', gustos: pote.gustos.map((g) => g.nombre),
    }));
    const productos = this.actual.productos()
      .filter((i) => cantidades[i.id] > 0)
      .map((i): RenglonPedido => ({ item_id: i.id, nombre: i.nombre, cantidad: cantidades[i.id], precio: i.precio, unidad: i.unidad }));
    return [...potes, ...productos];
  });

  /** Productos que eligió: los que están en cero no se muestran. */
  protected readonly elegidos = computed(() => this.actual.productos().filter((i) => this.carrito.cantidad(i.id) > 0));

  protected readonly total = computed(() => (this.actual.negocio()?.mostrar_precios ? totalDe(this.renglones()) : null));

  /** Lo que falta completar, en palabras simples. */
  protected readonly faltantes = computed(() => {
    const c = this.actual.config();
    const faltan: string[] = [];
    if (!c) return faltan;
    if (!this.renglones().length) faltan.push(this.actual.gustos().length ? tr('Armá un helado o elegí un postre.') : tr('Elegí al menos un producto.'));
    for (const p of this.potes()) if (p.problema) faltan.push(p.problema);
    if (c.pide_fecha && this.fecha() < this.hoy) faltan.push(tr('Elegí el día.'));
    if (c.pide_entrega && this.modalidad() === 'envio' && this.direccion().trim().length < 4) faltan.push(tr('Escribí la dirección para el envío.'));
    if (this.nombre().trim().length < 2) faltan.push(tr('Escribí tu nombre.'));
    if (soloDigitos(this.telefono()).length < 6) faltan.push(tr('Escribí tu teléfono con el código de área.'));
    return faltan;
  });

  constructor() {
    // El helado se sirve en el momento: el día ya viene puesto en hoy.
    effect(() => {
      const config = this.actual.config();
      if (this.fechaPuesta || !config) return;
      this.fechaPuesta = true;
      if (config.pide_fecha && config.fecha_por_defecto === 'hoy' && !this.fecha()) this.fecha.set(this.hoy);
    });
  }

  /** Guarda y después abre WhatsApp. */
  async enviar(): Promise<void> {
    this.intento.set(true);
    this.error.set('');
    const completo = this.actual.completo();
    if (!completo || this.faltantes().length || this.enviando()) return;

    this.enviando.set(true);
    // Pudo terminarse un gusto mientras completaba sus datos: se fija justo antes de guardar.
    if (this.carrito.potes().length) await this.actual.refrescarItems();
    if (this.faltantes().length) {
      this.enviando.set(false);
      return;
    }

    const { negocio, modulo } = completo;
    const c = modulo.config;
    const pedido: NuevoPedido = {
      negocio_id: negocio.id,
      tipo: modulo.tipo_solicitud,
      nombre: this.nombre().trim(),
      telefono: this.telefono().trim(),
      fecha: c.pide_fecha && this.fecha() ? this.fecha() : null,
      hora: c.pide_hora ? this.hora() : '',
      modalidad: c.pide_entrega ? this.modalidad() : '',
      direccion: c.pide_entrega && this.modalidad() === 'envio' ? this.direccion().trim() : '',
      items: this.renglones(),
      notas: this.notas().trim(),
      total_estimado: this.total(),
    };

    try {
      // 1) PRIMERO se guarda en la base.
      await this.repo.crearPedido(pedido);
    } catch (e) {
      this.registro.anotar('pedido_fallido', e instanceof Error ? e.message : '');
      this.error.set(e instanceof Error ? e.message : tr('No se pudo enviar. Probá de nuevo.'));
      this.enviando.set(false);
      return;
    }

    // 2) DESPUÉS se abre WhatsApp con el mensaje ya escrito.
    const whatsapp = negocio.whatsapp ? enlaceWhatsapp(negocio.whatsapp, this.armarMensaje(pedido)) : '';
    if (whatsapp) window.open(whatsapp, '_blank', 'noopener');

    this.carrito.vaciar();
    this.enviado.set({ whatsapp });
    this.enviando.set(false);
    window.scrollTo({ top: 0 });
  }

  /** Mensaje de WhatsApp en texto plano, fácil de leer para el dueño. */
  private armarMensaje(p: NuevoPedido): string {
    const t = this.actual.textos();
    const moneda = this.actual.negocio()?.moneda ?? '$';
    const lineas: string[] = [t.saludo_whatsapp];
    for (const r of p.items) lineas.push(`• ${textoRenglon(r)}`);
    if (p.total_estimado !== null && p.items.length) lineas.push(`${tr('Total estimado')}: ${formatearPrecio(p.total_estimado, moneda)}`);
    if (p.fecha) lineas.push(`${tr('Día')}: ${formatearDia(p.fecha)}`);
    if (p.hora) lineas.push(`${tr('Horario')}: ${p.hora}`);
    if (p.modalidad === 'retiro') lineas.push(tr('Entrega: retiro en el local'));
    if (p.modalidad === 'envio') lineas.push(tr('Entrega: envío a {x}', { x: p.direccion }));
    if (p.notas) lineas.push(`${tr('Mensaje')}: ${p.notas}`);
    lineas.push(`${tr('Nombre')}: ${p.nombre}`, `${tr('Teléfono')}: ${p.telefono}`);
    return lineas.join('\n');
  }
}
