import { ErrorHandler, Injectable, Injector, inject } from '@angular/core';
import { TipoRegistro } from './modelos';
import { NegocioActual } from './negocio-actual';
import { Repositorio } from './repositorio';
import { Ubicacion } from './ubicacion';
import { sinDatosPersonales } from './utilidades';
import { esCelular } from './visitas';

/** Tope por visita: un error que se repite no puede llenar la tabla. */
const MAXIMO = 10;

/**
 * Anotaciones técnicas que ve SOLO el programador (en /programador): errores,
 * pedidos que no se pudieron guardar, pedidos empezados e ingresos al panel.
 * No se anota nada de los clientes: ni nombre, ni teléfono, ni dirección, ni IP.
 */
@Injectable({ providedIn: 'root' })
export class Registro {
  private readonly repo = inject(Repositorio);
  private readonly actual = inject(NegocioActual);
  private readonly ubicacion = inject(Ubicacion);
  private readonly hechas = new Set<string>();

  /** Cada cosa se anota una sola vez por visita. */
  anotar(tipo: TipoRegistro, detalle = ''): void {
    const n = this.actual.negocio();
    if (!n || this.hechas.size >= MAXIMO) return;
    const limpio = sinDatosPersonales(detalle);
    const clave = `${n.id}:${tipo}:${limpio}`;
    if (this.hechas.has(clave)) return;
    this.hechas.add(clave);
    const registro = { negocio_id: n.id, tipo, detalle: limpio, pantalla: location.pathname.slice(0, 200), celular: esCelular() };
    void this.ubicacion.zona().then((zona) => this.repo.anotar({ ...registro, ...zona }));
  }
}

/** Además de mostrarlos en la consola, anota los errores inesperados. */
@Injectable()
export class ErroresAnotados extends ErrorHandler {
  private readonly inyector = inject(Injector);

  override handleError(error: unknown): void {
    super.handleError(error);
    try {
      const texto = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      this.inyector.get(Registro).anotar('error', texto);
    } catch {
      // Anotar un error nunca puede causar otro.
    }
  }
}
