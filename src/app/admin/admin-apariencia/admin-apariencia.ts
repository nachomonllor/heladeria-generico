import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, inject, signal } from '@angular/core';
import { Avisos } from '../../nucleo/avisos';
import { achicarImagen } from '../../nucleo/imagenes';
import { Negocio } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Repositorio } from '../../nucleo/repositorio';
import { COLORES_FONDO, COLORES_MARCA, DatosDeTema, calcularTema } from '../../nucleo/tema';

/**
 * Apariencia del sitio: fondo (color o imagen) y color de los botones.
 * - 12 colores sugeridos + "Elegir cualquier otro color" con el selector
 *   visual del navegador. NUNCA se muestran ni se piden códigos de color.
 * - Imagen de fondo con ajuste Rellenar / Mosaico / Centrar y un control
 *   para suavizarla.
 * - Si el fondo queda oscuro, los textos pasan a claros solos.
 * - Vista previa en vivo: lo que se ve acá es lo que se va a ver en la página.
 */
@Component({
  selector: 'app-admin-apariencia',
  imports: [TrPipe],
  templateUrl: './admin-apariencia.html',
  styleUrl: './admin-apariencia.scss',
})
export class AdminApariencia {
  protected readonly actual = inject(NegocioActual);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);

  protected readonly coloresFondo = COLORES_FONDO;
  protected readonly coloresMarca = COLORES_MARCA;
  protected readonly ajustes: { id: Negocio['fondo_ajuste']; nombre: string; ayuda: string }[] = [
    { id: 'rellenar', nombre: 'Rellenar', ayuda: 'La imagen cubre toda la pantalla.' },
    { id: 'mosaico', nombre: 'Mosaico', ayuda: 'La imagen se repite como azulejos.' },
    { id: 'centrar', nombre: 'Centrar', ayuda: 'La imagen queda una sola vez, en el medio.' },
  ];

  /** Borrador: lo que se está probando, todavía sin guardar. */
  protected readonly borrador = signal<DatosDeTema>({
    color_primario: '#b5536c',
    fondo_tipo: 'color',
    fondo_color: '#ffffff',
    fondo_imagen_url: null,
    fondo_imagen_tono: null,
    fondo_ajuste: 'rellenar',
    fondo_suavizado: 40,
  });
  /** Copia local de la imagen recién elegida, para verla al instante. */
  private readonly imagenLocal = signal<string | null>(null);

  protected readonly subiendo = signal(false);
  protected readonly guardando = signal(false);

  /** Tema calculado con el borrador: alimenta la vista previa. */
  protected readonly tema = computed(() => {
    const b = this.borrador();
    return calcularTema({ ...b, fondo_imagen_url: this.imagenLocal() ?? b.fondo_imagen_url });
  });
  protected readonly hayCambios = computed(() => {
    const n = this.actual.negocio();
    const b = this.borrador();
    return !!n && (Object.keys(b) as (keyof DatosDeTema)[]).some((clave) => b[clave] !== n[clave]);
  });

  constructor() {
    const n = this.actual.negocio();
    if (n) {
      this.borrador.set({
        color_primario: n.color_primario,
        fondo_tipo: n.fondo_tipo,
        fondo_color: n.fondo_color,
        fondo_imagen_url: n.fondo_imagen_url,
        fondo_imagen_tono: n.fondo_imagen_tono,
        fondo_ajuste: n.fondo_ajuste,
        fondo_suavizado: n.fondo_suavizado,
      });
    }
  }

  protected cambiar(cambios: Partial<DatosDeTema>): void {
    this.borrador.update((b) => ({ ...b, ...cambios }));
  }

  /** Elegir un color de fondo (sugerido o del selector visual). */
  protected elegirFondo(color: string): void {
    this.cambiar({ fondo_tipo: 'color', fondo_color: color.toLowerCase() });
  }

  protected elegirMarca(color: string): void {
    this.cambiar({ color_primario: color.toLowerCase() });
  }

  protected numero(evento: Event): number {
    return Number((evento.target as HTMLInputElement).value);
  }

  protected valor(evento: Event): string {
    return (evento.target as HTMLInputElement).value;
  }

  /** El dueño eligió una imagen de fondo: se achica, se sube y se usa. */
  async elegirImagen(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    const n = this.actual.negocio();
    if (!archivo || !n) return;
    this.subiendo.set(true);
    try {
      const lista = await achicarImagen(archivo);
      const local = URL.createObjectURL(lista.blob);
      const url = await this.repo.subirImagen(n.id, lista.blob, 'fondo');
      this.imagenLocal.set(local);
      this.cambiar({ fondo_tipo: 'imagen', fondo_imagen_url: url, fondo_imagen_tono: lista.tono });
      this.avisos.bien(tr('Imagen lista. Mirá la vista previa y tocá “Guardar”.'));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo subir la imagen.'));
    } finally {
      this.subiendo.set(false);
    }
  }

  async guardar(): Promise<void> {
    const n = this.actual.negocio();
    if (!n || this.guardando()) return;
    this.guardando.set(true);
    try {
      const cambios = { ...this.borrador() };
      await this.repo.actualizarNegocio(n.id, cambios);
      this.actual.aplicar(cambios);
      this.avisos.bien(tr('Apariencia guardada. Ya se ve en tu página.'));
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.guardando.set(false);
    }
  }
}
