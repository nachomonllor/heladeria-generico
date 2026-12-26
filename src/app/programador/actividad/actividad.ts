import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Actividad as Datos, ColumnaActividad, FilaActividad } from '../../nucleo/modelos';
import { Repositorio } from '../../nucleo/repositorio';
import { formatearMomento } from '../../nucleo/utilidades';
import { NOMBRES } from '../nombres';

interface Vista {
  columnas: ColumnaActividad[];
  agrupar: boolean;
  soloVisitas: boolean;
}

const COLUMNAS: { id: ColumnaActividad; nombre: string }[] = [
  { id: 'fecha', nombre: 'Fecha' },
  { id: 'negocio', nombre: 'Heladería' },
  { id: 'que', nombre: 'Qué pasó' },
  { id: 'pantalla', nombre: 'Pantalla' },
  { id: 'detalle', nombre: 'Detalle' },
  { id: 'origen', nombre: 'Llegó de' },
  { id: 'equipo', nombre: 'Equipo' },
  { id: 'ciudad', nombre: 'Ciudad' },
  { id: 'region', nombre: 'Región' },
  { id: 'pais', nombre: 'País' },
  { id: 'lat', nombre: 'Latitud' },
  { id: 'lon', nombre: 'Longitud' },
];

const POR_CIUDAD: Vista = { columnas: ['ciudad', 'region'], agrupar: true, soloVisitas: true };
const TODO: Vista = { columnas: COLUMNAS.map((c) => c.id), agrupar: false, soloVisitas: false };
const CLAVE = 'programador-actividad';

/** Visitas y anotaciones en una sola tabla: se tildan las columnas y, si se quiere, se agrupa y se cuenta. */
@Component({
  selector: 'app-actividad',
  templateUrl: './actividad.html',
  styleUrl: './actividad.scss',
})
export class Actividad {
  private readonly repo = inject(Repositorio);
  readonly dias = input.required<number>();

  protected readonly todas = COLUMNAS;
  protected readonly vista = signal<Vista>(leerVista());
  protected readonly datos = signal<Datos | null>(null);
  protected readonly error = signal('');
  /** Las columnas y el modo con los que se pidieron los datos que se ven. */
  protected readonly mostrada = signal<Vista>(POR_CIUDAD);
  protected readonly visibles = computed(() => COLUMNAS.filter((c) => this.mostrada().columnas.includes(c.id)));
  protected readonly esPorCiudad = computed(() => iguales(this.vista(), POR_CIUDAD));
  protected readonly esTodo = computed(() => iguales(this.vista(), TODO));

  private pedido = 0;

  constructor() {
    effect(() => void this.cargar(this.vista(), this.dias()));
  }

  protected verPorCiudad(): void {
    this.vista.set(POR_CIUDAD);
  }

  protected verTodo(): void {
    this.vista.set(TODO);
  }

  protected alternar(id: ColumnaActividad): void {
    this.vista.update((v) => ({
      ...v,
      columnas: COLUMNAS.map((c) => c.id).filter((c) => (c === id ? !v.columnas.includes(c) : v.columnas.includes(c))),
    }));
  }

  protected cambiar(campo: 'agrupar' | 'soloVisitas'): void {
    this.vista.update((v) => ({ ...v, [campo]: !v[campo] }));
  }

  protected texto(fila: FilaActividad, id: ColumnaActividad): string {
    const valor = fila[id];
    if (valor === null || valor === undefined || valor === '') return '–';
    if (id === 'que') return NOMBRES[valor as keyof typeof NOMBRES] ?? 'Visita';
    if (id === 'fecha') {
      // Agrupada viene solo el día (2026-12-26); suelta, con la hora.
      return this.mostrada().agrupar ? String(valor).split('-').reverse().join('/') : formatearMomento(String(valor));
    }
    return String(valor);
  }

  /** Enlace al mapa, si la fila trae la latitud y la longitud. */
  protected mapa(fila: FilaActividad, id: ColumnaActividad): string {
    if ((id !== 'lat' && id !== 'lon') || fila.lat == null || fila.lon == null) return '';
    return `https://www.google.com/maps?q=${fila.lat},${fila.lon}&z=11`;
  }

  private async cargar(vista: Vista, dias: number): Promise<void> {
    const este = ++this.pedido;
    guardarVista(vista);
    this.error.set('');
    if (!vista.columnas.length) {
      this.datos.set(null);
      return;
    }
    try {
      const datos = await this.repo.actividad(environment.rubro, dias, vista.columnas, vista.agrupar, vista.soloVisitas);
      // Si mientras tanto se tildó otra cosa, vale la última.
      if (este !== this.pedido) return;
      this.mostrada.set(vista);
      this.datos.set(datos);
    } catch (e) {
      if (este !== this.pedido) return;
      this.datos.set(null);
      this.error.set(e instanceof Error ? e.message : 'No se pudo cargar la actividad.');
    }
  }
}

function iguales(a: Vista, b: Vista): boolean {
  return a.agrupar === b.agrupar && a.soloVisitas === b.soloVisitas && a.columnas.join() === b.columnas.join();
}

// La última vista elegida queda en este navegador. Si no se puede guardar, se empieza por ciudad.
function leerVista(): Vista {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? '') as Partial<Vista>;
    const columnas = COLUMNAS.map((c) => c.id).filter((c) => v.columnas?.includes(c));
    if (columnas.length) return { columnas, agrupar: !!v.agrupar, soloVisitas: !!v.soloVisitas };
  } catch {
    // Sin vista guardada.
  }
  return POR_CIUDAD;
}

function guardarVista(vista: Vista): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(vista));
  } catch {
    // No es importante.
  }
}
