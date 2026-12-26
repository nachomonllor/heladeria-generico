import { TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avisos } from '../../nucleo/avisos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Autenticacion, Repositorio } from '../../nucleo/repositorio';
import { aBase64Url, copiarTexto } from '../../nucleo/utilidades';
import { descargarRespaldo, leerRespaldo, restaurarRespaldo } from '../respaldo';


/**
 * Ajustes: contraseña, respaldos, acciones masivas y link de acceso directo.
 *
 * Las acciones masivas son las únicas "peligrosas" del panel, y aun así:
 *   1) exigen escribir BORRAR,
 *   2) bajan un respaldo automáticamente ANTES de hacer nada,
 *   3) mandan todo a la papelera en vez de borrar (se puede restaurar).
 */
@Component({
  selector: 'app-admin-ajustes',
  imports: [TrPipe, FormsModule],
  templateUrl: './admin-ajustes.html',
  styleUrl: './admin-ajustes.scss',
})
export class AdminAjustes {
  protected readonly actual = inject(NegocioActual);
  protected readonly auth = inject(Autenticacion);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);

  /** Palabra para confirmar, en el idioma del panel. */
  protected readonly palabra = computed(() => tr('BORRAR'));

  // Contraseña
  protected readonly claveNueva = signal('');
  protected readonly claveRepetida = signal('');
  protected readonly cambiandoClave = signal(false);

  // Respaldo
  protected readonly ocupadoRespaldo = signal(false);

  // Acciones masivas
  protected readonly accion = signal<'' | 'items' | 'pedidos'>('');
  protected readonly confirmacion = signal('');
  protected readonly ejecutando = signal(false);

  // Link de acceso directo
  protected readonly claveActual = signal('');
  protected readonly enlaceDirecto = signal('');
  protected readonly generando = signal(false);

  // ----- Contraseña -----

  async cambiarClave(): Promise<void> {
    if (this.claveNueva().length < 8) {
      this.avisos.error(null, tr('La contraseña nueva tiene que tener al menos 8 letras o números.'));
      return;
    }
    if (this.claveNueva() !== this.claveRepetida()) {
      this.avisos.error(null, tr('Las dos contraseñas no son iguales. Escribilas de nuevo.'));
      return;
    }
    this.cambiandoClave.set(true);
    try {
      await this.auth.cambiarClave(this.claveNueva());
      this.claveNueva.set('');
      this.claveRepetida.set('');
      this.enlaceDirecto.set('');
      this.avisos.bien(tr('Contraseña cambiada. Si tenías un link de acceso directo, dejó de funcionar.'));
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.cambiandoClave.set(false);
    }
  }

  // ----- Respaldo -----

  async descargar(): Promise<void> {
    const n = this.actual.negocio();
    if (!n) return;
    this.ocupadoRespaldo.set(true);
    try {
      const nombre = await descargarRespaldo(this.repo, n);
      this.avisos.bien(tr('Respaldo descargado: {x}', { x: nombre }));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo armar el respaldo.'));
    } finally {
      this.ocupadoRespaldo.set(false);
    }
  }

  async restaurar(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    const n = this.actual.negocio();
    if (!archivo || !n) return;
    this.ocupadoRespaldo.set(true);
    try {
      const respaldo = leerRespaldo(await archivo.text());
      const resultado = await restaurarRespaldo(this.repo, n, respaldo);
      await this.actual.cargar(n.slug, true);
      this.avisos.bien(tr('Respaldo restaurado: {n} actualizados y {c} recuperados.', { n: resultado.actualizados, c: resultado.creados }));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo restaurar el respaldo.'));
    } finally {
      this.ocupadoRespaldo.set(false);
    }
  }

  // ----- Acciones masivas -----

  protected abrir(accion: 'items' | 'pedidos'): void {
    this.accion.set(accion);
    this.confirmacion.set('');
  }

  protected cancelar(): void {
    this.accion.set('');
    this.confirmacion.set('');
  }

  async ejecutar(): Promise<void> {
    const n = this.actual.negocio();
    const accion = this.accion();
    if (!n || !accion || this.confirmacion() !== this.palabra() || this.ejecutando()) return;
    this.ejecutando.set(true);
    try {
      // 1) Respaldo automático ANTES de tocar nada.
      await descargarRespaldo(this.repo, n);

      // 2) Todo a la papelera (no se borra nada).
      const ahora = new Date().toISOString();
      let cuantos = 0;
      if (accion === 'items') {
        const items = (await this.repo.listarItemsAdmin(n.id)).filter((i) => !i.borrado_en);
        for (const item of items) await this.repo.actualizarItem(item.id, { borrado_en: ahora });
        cuantos = items.length;
        await this.actual.cargarItems();
      } else {
        const pedidos = (await this.repo.listarPedidos(n.id)).filter((p) => !p.borrado_en);
        for (const pedido of pedidos) await this.repo.actualizarPedido(pedido.id, { borrado_en: ahora });
        cuantos = pedidos.length;
      }
      this.cancelar();
      this.avisos.bien(tr('Listo: {n} a la papelera. Se descargó un respaldo antes, y los podés restaurar uno por uno.', { n: cuantos }));
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.ejecutando.set(false);
    }
  }

  // ----- Link de acceso directo -----

  /**
   * Arma /<slug>/admin/ingresar#acceso=<base64url(email\ncontraseña)>.
   * Antes verifica la contraseña volviendo a ingresar con ella.
   * OJO: base64 NO es encriptación: es solo una forma de escribirlo.
   */
  async generarEnlace(): Promise<void> {
    const email = this.auth.usuario()?.email ?? '';
    if (!email || !this.claveActual()) {
      this.avisos.error(null, tr('Escribí tu contraseña actual para armar el link.'));
      return;
    }
    this.generando.set(true);
    try {
      await this.auth.ingresar(email, this.claveActual());
      const codigo = aBase64Url(`${email}\n${this.claveActual()}`);
      this.enlaceDirecto.set(`${location.origin}${this.actual.enlace('admin/ingresar')}#acceso=${codigo}`);
      this.claveActual.set('');
    } catch {
      this.avisos.error(null, tr('Esa no es tu contraseña actual.'));
    } finally {
      this.generando.set(false);
    }
  }

  async copiarEnlace(): Promise<void> {
    if (await copiarTexto(this.enlaceDirecto())) this.avisos.bien(tr('Link copiado.'));
    else this.avisos.error(null, tr('No se pudo copiar. Mantené apretado el link para copiarlo.'));
  }
}
