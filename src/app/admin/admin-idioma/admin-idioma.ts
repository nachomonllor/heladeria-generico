import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IDIOMAS, Idioma, idiomaActual, seTraduce, tr, usarIdioma } from '../../idiomas/idioma';
import { TrPipe } from '../../idiomas/tr.pipe';
import { Avisos } from '../../nucleo/avisos';
import { Item } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Repositorio } from '../../nucleo/repositorio';
import { SECCIONES } from '../secciones';

/** Un solo idioma para todo: el panel del dueño y la página que ven los clientes. */
@Component({
  selector: 'app-admin-idioma',
  imports: [TrPipe, RouterLink],
  templateUrl: './admin-idioma.html',
  styleUrl: './admin-idioma.scss',
})
export class AdminIdioma {
  protected readonly actual = inject(NegocioActual);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);

  protected readonly idiomas = IDIOMAS;
  protected readonly elegido = computed(() => idiomaActual());
  protected readonly guardando = signal(false);
  private readonly items = signal<Item[]>([]);

  /** Lo que escribió el dueño y no está en el diccionario: queda como lo escribió. */
  protected readonly sinTraducir = computed(() =>
    this.items()
      .filter((i) => !i.borrado_en)
      .map((i) => ({
        id: i.id,
        nombre: tr(i.nombre),
        ruta: `${SECCIONES[i.clase].ruta}/${i.id}`,
        // Si el nombre ya se traduce, se muestra qué otra cosa quedó.
        falta: [i.nombre, i.descripcion, i.categoria, i.unidad].filter((texto) => texto && !seTraduce(texto)),
      }))
      .filter((i) => i.falta.length),
  );
  protected readonly textosSinTraducir = computed(() => {
    const n = this.actual.negocio();
    if (!n) return false;
    const escritos = [...Object.values(n.textos ?? {}), ...n.preguntas.flatMap((p) => [p.pregunta, p.respuesta])];
    return escritos.some((texto) => typeof texto === 'string' && !seTraduce(texto));
  });

  constructor() {
    void this.cargar();
  }

  private async cargar(): Promise<void> {
    const n = this.actual.negocio();
    // La lista de lo que falta es una ayuda: si no carga, igual se puede elegir.
    if (n) this.items.set(await this.repo.listarItemsAdmin(n.id).catch(() => []));
  }

  async elegir(idioma: Idioma): Promise<void> {
    const n = this.actual.negocio();
    const anterior = idiomaActual();
    if (!n || this.guardando() || idioma === anterior) return;
    this.guardando.set(true);
    try {
      // Primero se baja el idioma: así no se guarda uno que después no se pueda mostrar.
      await usarIdioma(idioma).catch(() => {
        throw new Error(tr('No se pudo cambiar el idioma: revisá tu conexión a internet y probá de nuevo.'));
      });
      await this.repo.actualizarNegocio(n.id, { idioma });
      this.actual.aplicar({ idioma });
      this.avisos.bien(tr('Listo: tu panel y tu página ya están en este idioma.'));
    } catch (e) {
      await usarIdioma(anterior).catch(() => undefined);
      this.avisos.error(e);
    } finally {
      this.guardando.set(false);
    }
  }
}
