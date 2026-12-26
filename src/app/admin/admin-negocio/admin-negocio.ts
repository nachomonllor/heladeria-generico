import { TrHorarioPipe, TrPipe } from '../../idiomas/tr.pipe';
import { tr } from '../../idiomas/idioma';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Figura } from '../../compartido/figura/figura';
import { LogoNegocio } from '../../compartido/logo-negocio/logo-negocio';
import { Avisos } from '../../nucleo/avisos';
import { direccionFavicon } from '../../nucleo/favicon';
import { achicarImagen, prepararFavicon } from '../../nucleo/imagenes';
import { Horario, Negocio, Pregunta, Textos, Version } from '../../nucleo/modelos';
import { NegocioActual } from '../../nucleo/negocio-actual';
import { Repositorio } from '../../nucleo/repositorio';
import { formatearMomento, juntarTextos } from '../../nucleo/utilidades';

/** Textos de cada sección que el dueño puede cambiar. */
const CAMPOS_DE_TEXTO: { clave: keyof Textos; etiqueta: string; largo: boolean }[] = [
  { clave: 'eslogan', etiqueta: 'Frase principal (se ve grande en el inicio)', largo: false },
  { clave: 'presentacion', etiqueta: 'Presentación del negocio', largo: true },
  { clave: 'titulo_items', etiqueta: 'Título de la lista', largo: false },
  { clave: 'texto_items', etiqueta: 'Texto de la lista', largo: true },
  { clave: 'titulo_formulario', etiqueta: 'Título del formulario', largo: false },
  { clave: 'texto_formulario', etiqueta: 'Texto del formulario', largo: true },
  { clave: 'texto_pie', etiqueta: 'Texto al pie de la página', largo: false },
];

/** Monedas para elegir (sin códigos raros: símbolo y nombre). */
const MONEDAS = [
  { simbolo: '$', nombre: 'Pesos ($)' },
  { simbolo: 'US$', nombre: 'Dólares (US$)' },
  { simbolo: '€', nombre: 'Euros (€)' },
  { simbolo: '₡', nombre: 'Colones (₡)' },
  { simbolo: 'S/', nombre: 'Soles (S/)' },
  { simbolo: 'Bs', nombre: 'Bolivianos (Bs)' },
  { simbolo: '₲', nombre: 'Guaraníes (₲)' },
  { simbolo: 'R$', nombre: 'Reales (R$)' },
];

/**
 * Datos del negocio: nombre, contacto, foto del inicio, logo, favicon, moneda, textos de cada sección,
 * horarios y preguntas frecuentes. Todo editable sin tocar código.
 */
@Component({
  selector: 'app-admin-negocio',
  imports: [TrPipe, TrHorarioPipe, FormsModule, Figura, LogoNegocio],
  templateUrl: './admin-negocio.html',
  styleUrl: './admin-negocio.scss',
})
export class AdminNegocio {
  protected readonly actual = inject(NegocioActual);
  private readonly repo = inject(Repositorio);
  private readonly avisos = inject(Avisos);

  protected readonly camposDeTexto = CAMPOS_DE_TEXTO;
  protected readonly monedas = MONEDAS;

  protected readonly nombre = signal('');
  protected readonly telefono = signal('');
  protected readonly whatsapp = signal('');
  protected readonly instagram = signal('');
  protected readonly facebook = signal('');
  protected readonly direccion = signal('');
  protected readonly localidad = signal('');
  protected readonly mapsUrl = signal('');
  protected readonly moneda = signal('$');
  protected readonly mostrarPrecios = signal(true);
  protected readonly usarIniciales = signal(true);
  protected readonly logoUrl = signal<string | null>(null);
  protected readonly faviconUrl = signal<string | null>(null);
  protected readonly portadaUrl = signal<string | null>(null);
  protected readonly textos = signal<Partial<Textos>>({});
  protected readonly horarios = signal<Horario[]>([]);
  protected readonly preguntas = signal<Pregunta[]>([]);

  protected readonly guardando = signal(false);
  protected readonly subiendo = signal(false);
  protected readonly subiendoFavicon = signal(false);
  protected readonly subiendoPortada = signal(false);
  protected readonly versiones = signal<Version[]>([]);
  protected readonly momento = formatearMomento;

  /** Textos por defecto del rubro: se muestran como sugerencia en cada campo. */
  protected readonly sugeridos = computed(() => {
    const juntos = juntarTextos(this.actual.modulo()?.textos ?? {}, this.actual.rubro()?.textos ?? {});
    return Object.fromEntries(Object.entries(juntos).map(([clave, texto]) => [clave, tr(texto)])) as unknown as Textos;
  });

  /** Cómo va a quedar el ícono de la pestaña con lo elegido hasta ahora. */
  protected readonly vistaFavicon = computed(() =>
    direccionFavicon({
      nombre: this.nombre() || tr('Negocio'),
      color_primario: this.actual.negocio()?.color_primario ?? '#c8372d',
      usar_iniciales: this.usarIniciales(),
      logo_url: this.logoUrl(),
      favicon_url: this.faviconUrl(),
    }),
  );

  constructor() {
    const n = this.actual.negocio();
    if (n) {
      this.llenar(n);
      void this.cargarVersiones();
    }
  }

  private llenar(n: Negocio): void {
    this.nombre.set(n.nombre);
    this.telefono.set(n.telefono);
    this.whatsapp.set(n.whatsapp);
    this.instagram.set(n.instagram);
    this.facebook.set(n.facebook);
    this.direccion.set(n.direccion);
    this.localidad.set(n.localidad);
    this.mapsUrl.set(n.maps_url);
    this.moneda.set(n.moneda);
    this.mostrarPrecios.set(n.mostrar_precios);
    this.usarIniciales.set(n.usar_iniciales);
    this.logoUrl.set(n.logo_url);
    this.faviconUrl.set(n.favicon_url ?? null);
    this.portadaUrl.set(n.portada_url ?? null);
    this.textos.set({ ...n.textos });
    this.horarios.set(n.horarios.map((h) => ({ ...h })));
    this.preguntas.set(n.preguntas.map((p) => ({ ...p })));
  }

  private async cargarVersiones(): Promise<void> {
    const n = this.actual.negocio();
    if (!n) return;
    try {
      this.versiones.set(await this.repo.listarVersiones(n.id, 'negocios', n.id));
    } catch {
      this.versiones.set([]);
    }
  }

  // ----- Textos, horarios y preguntas -----

  protected ponerTexto(clave: keyof Textos, valor: string): void {
    this.textos.update((t) => ({ ...t, [clave]: valor }));
  }

  protected cambiarHorario(indice: number, campo: keyof Horario, valor: string): void {
    this.horarios.update((lista) => lista.map((h, i) => (i === indice ? { ...h, [campo]: valor } : h)));
  }

  protected agregarHorario(): void {
    this.horarios.update((lista) => [...lista, { dias: '', horas: '' }]);
  }

  protected quitarHorario(indice: number): void {
    this.horarios.update((lista) => lista.filter((_, i) => i !== indice));
  }

  protected cambiarPregunta(indice: number, campo: keyof Pregunta, valor: string): void {
    this.preguntas.update((lista) => lista.map((p, i) => (i === indice ? { ...p, [campo]: valor } : p)));
  }

  protected agregarPregunta(): void {
    this.preguntas.update((lista) => [...lista, { pregunta: '', respuesta: '' }]);
  }

  protected quitarPregunta(indice: number): void {
    this.preguntas.update((lista) => lista.filter((_, i) => i !== indice));
  }

  // ----- Foto grande del inicio -----

  async elegirPortada(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    const n = this.actual.negocio();
    if (!archivo || !n) return;
    this.subiendoPortada.set(true);
    try {
      const lista = await achicarImagen(archivo);
      this.portadaUrl.set(await this.repo.subirImagen(n.id, lista.blob, 'portada'));
      this.avisos.bien(tr('Foto lista. No te olvides de tocar “Guardar”.'));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo subir la foto.'));
    } finally {
      this.subiendoPortada.set(false);
    }
  }

  // ----- Logo -----

  async elegirLogo(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    const n = this.actual.negocio();
    if (!archivo || !n) return;
    this.subiendo.set(true);
    try {
      const lista = await achicarImagen(archivo, 512);
      this.logoUrl.set(await this.repo.subirImagen(n.id, lista.blob, 'logo'));
      this.usarIniciales.set(false);
      this.avisos.bien(tr('Logo listo. No te olvides de tocar “Guardar”.'));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo subir el logo.'));
    } finally {
      this.subiendo.set(false);
    }
  }

  // ----- Favicon -----

  async elegirFavicon(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    const n = this.actual.negocio();
    if (!archivo || !n) return;
    this.subiendoFavicon.set(true);
    try {
      this.faviconUrl.set(await this.repo.subirImagen(n.id, await prepararFavicon(archivo), 'favicon'));
      this.avisos.bien(tr('Ícono listo. No te olvides de tocar “Guardar”.'));
    } catch (e) {
      this.avisos.error(e, tr('No se pudo subir el ícono.'));
    } finally {
      this.subiendoFavicon.set(false);
    }
  }

  // ----- Guardar -----

  async guardar(): Promise<void> {
    const n = this.actual.negocio();
    if (!n || this.guardando()) return;
    if (!this.nombre().trim()) {
      this.avisos.error(null, tr('El negocio tiene que tener un nombre.'));
      return;
    }
    const textos: Partial<Textos> = {};
    for (const [clave, valor] of Object.entries(this.textos())) {
      if (typeof valor === 'string' && valor.trim()) textos[clave as keyof Textos] = valor.trim();
    }
    const cambios: Partial<Negocio> = {
      nombre: this.nombre().trim(),
      telefono: this.telefono().trim(),
      whatsapp: this.whatsapp().replace(/\D/g, ''),
      instagram: this.instagram().trim(),
      facebook: this.facebook().trim(),
      direccion: this.direccion().trim(),
      localidad: this.localidad().trim(),
      maps_url: this.mapsUrl().trim(),
      moneda: this.moneda(),
      mostrar_precios: this.mostrarPrecios(),
      usar_iniciales: this.usarIniciales() || !this.logoUrl(),
      logo_url: this.logoUrl(),
      favicon_url: this.faviconUrl(),
      portada_url: this.portadaUrl(),
      textos,
      horarios: this.horarios().map((h) => ({ dias: h.dias.trim(), horas: h.horas.trim() })).filter((h) => h.dias || h.horas),
      preguntas: this.preguntas()
        .map((p) => ({ pregunta: p.pregunta.trim(), respuesta: p.respuesta.trim() }))
        .filter((p) => p.pregunta),
    };

    this.guardando.set(true);
    try {
      await this.repo.actualizarNegocio(n.id, cambios);
      this.actual.aplicar(cambios);
      this.whatsapp.set(cambios.whatsapp ?? '');
      await this.cargarVersiones();
      this.avisos.bien(tr('Cambios guardados. Ya se ven en tu página.'));
    } catch (e) {
      this.avisos.error(e);
    } finally {
      this.guardando.set(false);
    }
  }

  async usarVersion(version: Version): Promise<void> {
    const n = this.actual.negocio();
    if (!n) return;
    try {
      await this.repo.restaurarVersion(version.id);
      const completo = await this.actual.cargar(n.slug, true);
      if (completo) this.llenar(completo.negocio);
      await this.cargarVersiones();
      this.avisos.bien(tr('Listo: se volvió a esa versión.'));
    } catch (e) {
      this.avisos.error(e);
    }
  }

  protected nombreDe(version: Version): string {
    return String(version.datos['nombre'] ?? '');
  }
}
