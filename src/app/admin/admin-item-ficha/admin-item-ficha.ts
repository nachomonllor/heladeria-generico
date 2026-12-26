import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Figura } from '../../compartido/figura/figura';
import { PrecioPipe } from '../../compartido/precio.pipe';
import { Avisos } from '../../nucleo/avisos';
import { achicarImagen } from '../../nucleo/imagenes';
import { Clase, Item, Version } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Repositorio } from '../../nucleo/repositorio';
import { formatearMomento } from '../../nucleo/utilidades';
import { SECCIONES } from '../secciones';

/**
 * Ficha de un ítem: alta y edición, con su foto y sus versiones anteriores.
 * La foto se achica en el navegador (1600 px, WebP) antes de subirla.
 */
@Component({
  selector: 'app-admin-item-ficha',
  imports: [TrPipe, FormsModule, RouterLink, Figura, PrecioPipe],
  templateUrl: './admin-item-ficha.html',
  styleUrl: './admin-item-ficha.scss',
})
export class AdminItemFicha {
  protected readonly actual = inject(NegocioActual);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);
  private readonly router = inject(Router);
  private readonly foto = inject(ActivatedRoute).snapshot;
  private readonly id = this.foto.paramMap.get('id') ?? 'nuevo';
  protected readonly seccion = SECCIONES[(this.foto.data['clase'] as Clase | undefined) ?? 'producto'];

  protected readonly esNuevo = this.id === 'nuevo';
  protected readonly cargando = signal(!this.esNuevo);
  protected readonly guardando = signal(false);
  protected readonly subiendo = signal(false);
  protected readonly enPapelera = signal(false);

  // Campos de la ficha.
  protected readonly nombre = signal('');
  protected readonly descripcion = signal('');
  protected readonly categoria = signal('');
  protected readonly precio = signal<number | null>(null);
  protected readonly unidad = signal('');
  protected readonly gramos = signal<number | null>(null);
  protected readonly maxGustos = signal<number | null>(null);
  protected readonly fotoUrl = signal<string | null>(null);
  protected readonly activo = signal(true);
  protected readonly destacado = signal(false);

  protected readonly versiones = signal<Version[]>([]);
  /** Categorías que ya usa el negocio, para sugerirlas al escribir. */
  protected readonly categorias = computed(() => [...new Set(this.actual.items().filter((i) => i.clase === this.seccion.clase).map((i) => i.categoria).filter(Boolean))]);

  protected readonly momento = formatearMomento;

  /** Si el nombre tiene traducción, el cliente no lee lo mismo que está escrito acá. */
  protected readonly nombreEnPagina = computed(() => {
    const traducido = tr(this.nombre().trim());
    return traducido === this.nombre().trim() ? '' : traducido;
  });

  constructor() {
    void this.actual.cargarItems();
    if (!this.esNuevo) void this.cargar();
  }

  private async cargar(): Promise<void> {
    const n = this.actual.negocio();
    if (!n) return;
    try {
      const item = await this.repo.obtenerItem(this.id);
      if (!item || item.negocio_id !== n.id || item.clase !== this.seccion.clase) {
        this.avisos.error(null, tr('No encontramos esa ficha.'));
        await this.volver();
        return;
      }
      this.llenar(item);
      this.versiones.set(await this.repo.listarVersiones(n.id, 'items', this.id));
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.cargando.set(false);
    }
  }

  private llenar(item: Item): void {
    this.nombre.set(item.nombre);
    this.descripcion.set(item.descripcion);
    this.categoria.set(item.categoria);
    this.precio.set(item.precio);
    this.unidad.set(item.unidad);
    this.gramos.set(item.gramos);
    this.maxGustos.set(item.max_gustos);
    this.fotoUrl.set(item.foto_url);
    this.activo.set(item.activo);
    this.destacado.set(item.destacado);
    this.enPapelera.set(!!item.borrado_en);
  }

  /** El dueño eligió una foto: se achica y se sube a la carpeta del negocio. */
  async elegirFoto(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    const n = this.actual.negocio();
    if (!archivo || !n) return;
    this.subiendo.set(true);
    try {
      const lista = await achicarImagen(archivo);
      this.fotoUrl.set(await this.repo.subirImagen(n.id, lista.blob, 'items'));
      this.avisos.bien(tr('Foto lista. No te olvides de tocar “Guardar”.'));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo subir la foto.'));
    } finally {
      this.subiendo.set(false);
    }
  }

  async guardar(): Promise<void> {
    const n = this.actual.negocio();
    if (!n || this.guardando()) return;
    if (this.nombre().trim().length < 1) {
      this.avisos.error(null, tr('Escribí el nombre.'));
      return;
    }
    const esTamano = this.seccion.clase === 'tamano';
    const entero = (valor: number | null, desde: number, hasta: number) => {
      const numero = Math.round(Number(valor));
      return valor !== null && numero >= desde && numero <= hasta ? numero : null;
    };
    const gramos = entero(this.gramos(), 1, 20000);
    const maxGustos = entero(this.maxGustos(), 1, 12);
    if (esTamano && gramos === null) {
      this.avisos.error(null, tr('Escribí cuánto pesa, en gramos. Por ejemplo, 500 para medio kilo.'));
      return;
    }
    if (esTamano && maxGustos === null) {
      this.avisos.error(null, tr('Escribí cuántos gustos entran, de 1 a 12.'));
      return;
    }
    const precio = this.precio();
    const datos: Partial<Item> = {
      nombre: this.nombre().trim(),
      descripcion: this.descripcion().trim(),
      categoria: this.categoria().trim(),
      precio: precio === null || Number.isNaN(Number(precio)) || Number(precio) < 0 ? null : Number(precio),
      unidad: this.unidad().trim(),
      foto_url: this.fotoUrl(),
      activo: this.activo(),
      destacado: this.destacado(),
      ...(esTamano ? { gramos, max_gustos: maxGustos } : {}),
    };

    this.guardando.set(true);
    try {
      if (this.esNuevo) {
        // Va al final de la lista.
        const existentes = await this.repo.listarItemsAdmin(n.id);
        const orden = Math.max(0, ...existentes.map((i) => i.orden)) + 10;
        await this.repo.crearItem({ ...datos, negocio_id: n.id, nombre: datos.nombre ?? '', clase: this.seccion.clase, orden });
        this.avisos.bien(tr('Guardado. Ya se ve en tu página.'));
        await this.volver();
      } else {
        await this.repo.actualizarItem(this.id, datos);
        this.versiones.set(await this.repo.listarVersiones(n.id, 'items', this.id));
        this.avisos.bien(tr('Cambios guardados.'));
      }
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.guardando.set(false);
    }
  }

  /** "Usar esta versión": la base vuelve a poner esos datos y guarda la versión actual. */
  async usarVersion(version: Version): Promise<void> {
    try {
      await this.repo.restaurarVersion(version.id);
      await this.cargar();
      this.avisos.bien(tr('Listo: se volvió a esa versión.'));
    } catch (e) {
      this.avisos.error(e);
    }
  }

  async mandarAPapelera(): Promise<void> {
    try {
      await this.repo.actualizarItem(this.id, { borrado_en: new Date().toISOString() });
      this.avisos.bien(tr('Se mandó a la papelera. Lo podés restaurar cuando quieras.'));
      await this.volver();
    } catch (e) {
      this.avisos.error(e);
    }
  }

  async restaurar(): Promise<void> {
    try {
      await this.repo.actualizarItem(this.id, { borrado_en: null });
      this.enPapelera.set(false);
      this.avisos.bien(tr('Restaurado: volvió a la lista.'));
    } catch (e) {
      this.avisos.error(e);
    }
  }

  private volver(): Promise<boolean> {
    return this.router.navigateByUrl(this.actual.enlace(this.seccion.ruta));
  }

  /** Texto de un dato guardado en una versión anterior. */
  protected dato(version: Version, campo: string): string {
    const valor = version.datos[campo];
    return valor === null || valor === undefined ? '' : String(valor);
  }

  protected precioDe(version: Version): number | null {
    const valor = version.datos['precio'];
    return valor === null || valor === undefined ? null : Number(valor);
  }

  protected nombreAccion(version: Version): string {
    return tr(version.accion === 'borrado' ? 'Antes de borrarlo' : version.accion === 'recuperado' ? 'Cuando estaba en la papelera' : 'Versión anterior');
  }
}
