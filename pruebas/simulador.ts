// SIMULADOR DE SUPABASE PARA LAS PRUEBAS END-TO-END
//
// El sandbox donde corren las pruebas no llega a Supabase, así que todas las
// llamadas a https://<proyecto>.supabase.co se atienden acá con page.route:
// PostgREST (tablas y funciones), Auth y Storage, con los datos en memoria.
//
// Los datos de base (módulos, rubros y negocios de ejemplo) NO están copiados:
// se leen de supabase/esquema.sql y pruebas/datos-de-prueba.sql, así las pruebas
// usan la misma configuración que la base real.
//
// El simulador imita lo que hacen las políticas RLS y los triggers:
//   - el público solo ve negocios activos e ítems activos y no borrados;
//   - pedidos e historial solo los ve el dueño de ese negocio;
//   - las visitas no se pueden leer; solo insertar (y nunca de /admin);
//   - cada UPDATE guarda la fila anterior en historial (salvo orden/destacado);
//   - cualquier DELETE se rechaza y queda anotado para que la prueba falle.
import { Page, Request, Route } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const SUPABASE = 'https://tuwlrspqlkpqatnaintx.supabase.co';
export const BUCKET = 'plataforma-negocios';
export const CLAVE = 'clave-de-prueba-123';

type Fila = Record<string, any>;

interface Usuario {
  id: string;
  email: string;
  clave: string;
}

/** Una llamada que hizo la app a "Supabase". */
export interface Llamada {
  metodo: string;
  ruta: string;
  consulta: Record<string, string>;
  cuerpo: any;
  usuario: string | null;
}

// ---------------------------------------------------------------------------
// Lectura de los datos de base desde los .sql
// ---------------------------------------------------------------------------
function leerSql(nombre: string): string {
  // Las pruebas se corren desde la raíz del proyecto (donde está playwright.config.ts).
  return readFileSync(resolve(process.cwd(), 'supabase', nombre), 'utf8');
}

function leerModulos(sql: string): Fila[] {
  const patron = /\('([a-z_]+)', '([^']+)', '([a-z]+)', (\d+),\s*'(\{[^']*\})',\s*'(\[[^']*\])',\s*'(\{[^']*\})'\)/g;
  return [...sql.matchAll(patron)].map((m) => ({
    id: m[1], nombre: m[2], tipo_solicitud: m[3], orden: Number(m[4]),
    config: JSON.parse(m[5]), estados: JSON.parse(m[6]), textos: JSON.parse(m[7]),
  }));
}

function leerRubros(sql: string): Fila[] {
  const patron = /\('([a-z0-9-]+)',\s*'([^']+)',\s*'([a-z_]+)',\s*'([a-z]+)',\s*(\d+),\s*'(\{[^']*\})',\s*'(\{[^']*\})'\s*[,)]/g;
  return [...sql.matchAll(patron)].map((m) => ({
    id: m[1], nombre: m[2], modulo_id: m[3], figura: m[4], orden: Number(m[5]),
    paleta: JSON.parse(m[6]), textos: JSON.parse(m[7]),
    secciones: ['presentacion', 'horarios', 'ubicacion', 'whatsapp', 'redes', 'preguntas'], activo: true,
  }));
}

function leerEjemplos(sql: string, rubros: Fila[]): { negocios: Fila[]; items: Fila[] } {
  const patron = /cargar_ejemplo\('([^']+)', '([^']+)', '([^']+)',\s*'([^']*)', '([^']*)',\s*'(\[\[[\s\S]*?\]\])'\);/g;
  const negocios: Fila[] = [];
  const items: Fila[] = [];
  const ahora = new Date().toISOString();
  for (const m of sql.matchAll(patron)) {
    const rubro = rubros.find((r) => r.id === m[3]);
    if (!rubro) throw new Error(`ejemplos.sql usa un rubro que no existe: ${m[3]}`);
    const id = randomUUID();
    negocios.push({
      id, slug: m[1], nombre: m[2], rubro_id: m[3],
      textos: { eslogan: m[4], presentacion: m[5] },
      preguntas: [
        { pregunta: '¿Cómo se paga?', respuesta: 'Efectivo o transferencia.' },
        { pregunta: '¿Atienden los feriados?', respuesta: 'Consultanos por WhatsApp.' },
      ],
      horarios: [
        { dias: 'Lunes a viernes', horas: '9 a 13 y 16 a 20 h' },
        { dias: 'Sábados', horas: '9 a 14 h' },
        { dias: 'Domingos y feriados', horas: 'Cerrado' },
      ],
      logo_url: null, favicon_url: null, portada_url: null, usar_iniciales: true,
      color_primario: rubro.paleta.primario ?? '#b5536c',
      fondo_tipo: 'color', fondo_color: rubro.paleta.fondo ?? '#fffaf5',
      fondo_imagen_url: null, fondo_imagen_tono: null, fondo_ajuste: 'rellenar', fondo_suavizado: 40, idioma: 'es',
      direccion: 'Calle Falsa 123', localidad: 'Ciudad Ejemplo', maps_url: '',
      telefono: '11 0000-0000', whatsapp: '5491100000000', instagram: 'negocio.de.ejemplo', facebook: '',
      moneda: '$', mostrar_precios: true, zona_horaria: 'America/Argentina/Buenos_Aires',
      es_ejemplo: true, activo: true, borrado_en: null, creado_en: ahora, actualizado_en: ahora,
    });
    (JSON.parse(m[6]) as any[][]).forEach((i, indice) => {
      items.push({
        id: randomUUID(), negocio_id: id, nombre: i[0], descripcion: i[1] ?? '', categoria: i[2] ?? '',
        precio: i[3] ?? null, unidad: i[4] ?? '', detalle: '', duracion_min: null,
        clase: i[5] ?? 'producto', gramos: i[6]?.[0] ?? null, max_gustos: i[6]?.[1] ?? null, alcanza_gramos: null,
        foto_url: null, activo: true, destacado: indice < 3 || i[5] === 'tamano', orden: (indice + 1) * 10,
        borrado_en: null, creado_en: ahora, actualizado_en: ahora,
      });
    });
  }
  return { negocios, items };
}

// ---------------------------------------------------------------------------
// El simulador
// ---------------------------------------------------------------------------
export class Simulador {
  modulos: Fila[];
  rubros: Fila[];
  negocios: Fila[];
  items: Fila[];
  pedidos: Fila[] = [];
  visitas: Fila[] = [];
  registro: Fila[] = [];
  consultasDeZona = 0;
  fallarZona = false;
  /** Usuarios que son programadores. */
  programadores: string[] = [];
  historial: Fila[] = [];
  administradores: { negocio_id: string; user_id: string }[] = [];
  usuarios: Usuario[] = [];
  /** Archivos subidos a Storage: ruta -> contenido. */
  archivos = new Map<string, { cuerpo: Buffer; tipo: string }>();
  /** Todas las llamadas, en orden. */
  llamadas: Llamada[] = [];
  /** Línea de tiempo para verificar el orden "guardar -> WhatsApp". */
  eventos: string[] = [];
  /** Intentos de DELETE (tiene que quedar siempre vacío). */
  borrados: Llamada[] = [];
  /** Si es true, guardar un pedido falla (para probar que NO se abre WhatsApp). */
  fallarPedidos = false;

  private fichas = new Map<string, string>(); // token -> id de usuario
  private idHistorial = 1;
  private idVisita = 1;

  constructor() {
    const esquema = leerSql('esquema.sql');
    this.modulos = leerModulos(esquema);
    // El rubro con gustos está en su propio archivo.
    this.rubros = [...leerRubros(esquema), ...leerRubros(leerSql('heladeria.sql'))];
    const ejemplos = leerEjemplos(readFileSync(resolve(process.cwd(), 'pruebas', 'datos-de-prueba.sql'), 'utf8'), this.rubros);
    this.negocios = ejemplos.negocios;
    this.items = ejemplos.items;
    if (this.modulos.length !== 6 || this.rubros.length < 38 || this.negocios.length !== 3) {
      throw new Error(`No se pudieron leer los .sql: ${this.modulos.length} módulos, ${this.rubros.length} rubros, ${this.negocios.length} negocios`);
    }
  }

  // ----- Ayudas para armar cada prueba -----

  negocio(slug: string): Fila {
    const n = this.negocios.find((x) => x.slug === slug);
    if (!n) throw new Error(`No existe el negocio de prueba ${slug}`);
    return n;
  }

  moduloDe(slug: string): Fila {
    const rubro = this.rubros.find((r) => r.id === this.negocio(slug).rubro_id)!;
    return this.modulos.find((m) => m.id === rubro.modulo_id)!;
  }

  /** Los productos sueltos; con `clase`, los gustos o los tamaños. */
  itemsDe(slug: string, clase = 'producto'): Fila[] {
    const id = this.negocio(slug).id;
    return this.items.filter((i) => i.negocio_id === id && i.clase === clase).sort((a, b) => a.orden - b.orden);
  }

  gusto(nombre: string, slug = 'heladeria'): Fila {
    return this.itemsDe(slug, 'gusto').find((g) => g.nombre === nombre)!;
  }

  /** Crea un usuario; si se pasa un slug, queda como dueño de ese negocio. */
  crearUsuario(email: string, slugDueno?: string): Usuario {
    const usuario = { id: randomUUID(), email, clave: CLAVE };
    this.usuarios.push(usuario);
    if (slugDueno) this.administradores.push({ negocio_id: this.negocio(slugDueno).id, user_id: usuario.id });
    return usuario;
  }

  /** Carga un pedido como si lo hubiera mandado un cliente. */
  agregarPedido(slug: string, datos: Fila = {}): Fila {
    const ahora = new Date().toISOString();
    const pedido = {
      id: randomUUID(), negocio_id: this.negocio(slug).id, tipo: this.moduloDe(slug).tipo_solicitud,
      nombre: 'Cliente de prueba', telefono: '11 5555-0000', fecha: null, hora: '', modalidad: '', direccion: '',
      items: [], notas: '', total_estimado: null, estado: 'pendiente', borrado_en: null, creado_en: ahora, actualizado_en: ahora,
      ...datos,
    };
    this.pedidos.push(pedido);
    return pedido;
  }

  llamadasA(metodo: string, ruta: string): Llamada[] {
    return this.llamadas.filter((l) => l.metodo === metodo && l.ruta === ruta);
  }

  /** Engancha el simulador a una página. */
  async instalar(page: Page): Promise<void> {
    await page.route(`${SUPABASE}/**`, (ruta) => this.atender(ruta));
    // Servicio de zona aproximada: manda la IP, y la página la tiene que descartar.
    await page.route('https://get.geojs.io/**', (ruta) => {
      this.consultasDeZona++;
      if (this.fallarZona) return ruta.abort();
      return ruta.fulfill({
        status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json',
        body: JSON.stringify({ ip: '203.0.113.9', city: 'Wilde', region: 'Buenos Aires', latitude: '-34.70312', longitude: '-58.31987', organization_name: 'Proveedor' }),
      });
    });
  }

  // ----- Atención de llamadas -----

  private esAdmin(usuario: string | null, negocioId: string): boolean {
    return !!usuario && this.administradores.some((a) => a.user_id === usuario && a.negocio_id === negocioId);
  }

  private async atender(ruta: Route): Promise<void> {
    const pedido = ruta.request();
    const url = new URL(pedido.url());
    const metodo = pedido.method();
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
      'access-control-expose-headers': '*',
    };
    if (metodo === 'OPTIONS') return ruta.fulfill({ status: 204, headers: cors });

    const usuario = this.usuarioDe(pedido);
    const consulta = Object.fromEntries(url.searchParams.entries());
    const llamada: Llamada = { metodo, ruta: url.pathname, consulta, cuerpo: this.cuerpoDe(pedido), usuario };
    this.llamadas.push(llamada);

    const json = (status: number, cuerpo: unknown) =>
      ruta.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const sinPermiso = (mensaje = 'permission denied') => json(403, { code: '42501', message: mensaje, details: null, hint: null });

    try {
      // Nada se borra: ningún DELETE tiene que llegar nunca.
      if (metodo === 'DELETE') {
        this.borrados.push(llamada);
        return sinPermiso('permission denied (DELETE revocado)');
      }
      if (url.pathname.startsWith('/auth/v1/')) return this.atenderAuth(ruta, llamada, json);
      if (url.pathname.startsWith('/storage/v1/')) return this.atenderStorage(ruta, pedido, llamada, cors, json, sinPermiso);
      if (url.pathname.startsWith('/rest/v1/rpc/')) return this.atenderFuncion(llamada, json, sinPermiso);
      if (url.pathname.startsWith('/rest/v1/')) return this.atenderTabla(ruta, pedido, llamada, cors, json, sinPermiso);
      return json(404, { message: 'ruta no simulada' });
    } catch (error) {
      return json(500, { message: `Error del simulador: ${error}` });
    }
  }

  private usuarioDe(pedido: Request): string | null {
    const ficha = (pedido.headers()['authorization'] ?? '').replace(/^Bearer\s+/i, '');
    return this.fichas.get(ficha) ?? null;
  }

  private cuerpoDe(pedido: Request): any {
    const tipo = pedido.headers()['content-type'] ?? '';
    if (!tipo.includes('json')) return null;
    try {
      return pedido.postDataJSON();
    } catch {
      return null;
    }
  }

  // ----- Auth -----

  private sesion(u: Usuario): Fila {
    const base64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const vence = Math.floor(Date.now() / 1000) + 3600;
    const ficha = `${base64({ alg: 'HS256', typ: 'JWT' })}.${base64({ sub: u.id, email: u.email, role: 'authenticated', exp: vence })}.${randomUUID()}`;
    this.fichas.set(ficha, u.id);
    return {
      access_token: ficha, token_type: 'bearer', expires_in: 3600, expires_at: vence, refresh_token: randomUUID(),
      user: this.usuarioPublico(u),
    };
  }

  private usuarioPublico(u: Usuario): Fila {
    const ahora = new Date().toISOString();
    return {
      id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: ahora,
      app_metadata: { provider: 'email' }, user_metadata: {}, created_at: ahora, updated_at: ahora,
    };
  }

  private atenderAuth(ruta: Route, l: Llamada, json: (s: number, c: unknown) => Promise<void>): Promise<void> {
    const actual = this.usuarios.find((u) => u.id === l.usuario);
    if (l.ruta === '/auth/v1/token' && l.consulta['grant_type'] === 'password') {
      const u = this.usuarios.find((x) => x.email.toLowerCase() === String(l.cuerpo?.email ?? '').toLowerCase());
      if (!u || u.clave !== l.cuerpo?.password) {
        return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      }
      this.eventos.push(`ingreso:${u.email}`);
      return json(200, this.sesion(u));
    }
    if (l.ruta === '/auth/v1/token') {
      return actual ? json(200, this.sesion(actual)) : json(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    }
    if (l.ruta === '/auth/v1/user' && l.metodo === 'GET') {
      return actual ? json(200, this.usuarioPublico(actual)) : json(401, { msg: 'invalid JWT' });
    }
    if (l.ruta === '/auth/v1/user' && l.metodo === 'PUT') {
      if (!actual) return json(401, { msg: 'invalid JWT' });
      if (l.cuerpo?.password) {
        actual.clave = l.cuerpo.password;
        this.eventos.push('clave-cambiada');
      }
      return json(200, this.usuarioPublico(actual));
    }
    if (l.ruta === '/auth/v1/logout') return ruta.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    return json(404, { msg: 'auth: ruta no simulada' });
  }

  // ----- Storage -----

  private atenderStorage(
    ruta: Route, pedido: Request, l: Llamada, cors: Record<string, string>,
    json: (s: number, c: unknown) => Promise<void>, sinPermiso: (m?: string) => Promise<void>,
  ): Promise<void> {
    const publica = `/storage/v1/object/public/${BUCKET}/`;
    const subida = `/storage/v1/object/${BUCKET}/`;
    if (l.metodo === 'GET' && l.ruta.startsWith(publica)) {
      const archivo = this.archivos.get(decodeURIComponent(l.ruta.slice(publica.length)));
      if (!archivo) return json(404, { message: 'Object not found' });
      return ruta.fulfill({ status: 200, headers: { ...cors, 'content-type': archivo.tipo }, body: archivo.cuerpo });
    }
    if (l.metodo === 'POST' && l.ruta.startsWith(subida)) {
      const nombre = decodeURIComponent(l.ruta.slice(subida.length));
      // Como la política del bucket: solo el dueño, y solo en la carpeta de su negocio.
      if (!this.esAdmin(l.usuario, nombre.split('/')[0])) return sinPermiso('new row violates row-level security policy');
      if (this.archivos.has(nombre)) return json(409, { message: 'The resource already exists' });
      const { cuerpo, tipo } = this.archivoDe(pedido);
      if (!tipo.startsWith('image/') || cuerpo.length > 5 * 1024 * 1024) return json(400, { message: 'mime type or size not allowed' });
      this.archivos.set(nombre, { cuerpo, tipo });
      this.eventos.push(`subida:${nombre}`);
      return json(200, { Key: `${BUCKET}/${nombre}`, Id: randomUUID() });
    }
    // No hay políticas de update ni de delete en el bucket.
    return sinPermiso('storage: operación no permitida');
  }

  /**
   * El archivo que viene en una subida. supabase-js manda los Blob como
   * multipart/form-data: se busca la parte que trae el archivo.
   */
  private archivoDe(pedido: Request): { cuerpo: Buffer; tipo: string } {
    const datos = pedido.postDataBuffer() ?? Buffer.alloc(0);
    const tipo = pedido.headers()['content-type'] ?? 'application/octet-stream';
    const limite = /boundary=(.+)$/.exec(tipo)?.[1];
    if (!tipo.startsWith('multipart/form-data') || !limite) return { cuerpo: datos, tipo };
    const marca = Buffer.from(`--${limite}`);
    let desde = datos.indexOf(marca);
    while (desde >= 0) {
      const hasta = datos.indexOf(marca, desde + marca.length);
      if (hasta < 0) break;
      const parte = datos.subarray(desde + marca.length + 2, hasta - 2); // sin los saltos de línea
      const corte = parte.indexOf('\r\n\r\n');
      const cabeceras = parte.subarray(0, corte).toString('utf8');
      if (/filename=/i.test(cabeceras)) {
        return { cuerpo: parte.subarray(corte + 4), tipo: /content-type:\s*([^\r\n]+)/i.exec(cabeceras)?.[1] ?? 'application/octet-stream' };
      }
      desde = hasta;
    }
    return { cuerpo: Buffer.alloc(0), tipo: 'application/octet-stream' };
  }

  // ----- Funciones (rpc) -----

  private atenderFuncion(
    l: Llamada, json: (s: number, c: unknown) => Promise<void>, sinPermiso: (m?: string) => Promise<void>,
  ): Promise<void> {
    const nombre = l.ruta.split('/').pop();
    const p = l.cuerpo ?? {};
    if (!l.usuario) return sinPermiso('permission denied for function');
    if (nombre === 'es_admin') return json(200, this.esAdmin(l.usuario, p.p_negocio));
    if (nombre === 'exportar_negocio') {
      if (!this.programadores.includes(l.usuario)) return sinPermiso('Sin permiso.');
      const n = this.negocio(p.p_slug);
      const de = (filas: Fila[]) => filas.filter((f) => f.negocio_id === n.id);
      return json(200, {
        negocio: n, items: de(this.items), pedidos: de(this.pedidos), historial: de(this.historial),
        visitas: [{ dia: '2026-12-25', cantidad: de(this.visitas).length }],
      });
    }
    if (nombre === 'tablero_programador') {
      if (!this.programadores.includes(l.usuario)) return sinPermiso('Sin permiso.');
      const de = (filas: Fila[], id: string, tipos?: string[]) => filas.filter((f) => f.negocio_id === id && (!tipos || tipos.includes(f.tipo)));
      const ultimo = (filas: Fila[]) => filas.map((f) => f.creado_en).sort().pop() ?? null;
      return json(200, {
        dias: p.p_dias,
        negocios: this.negocios.filter((n) => n.rubro_id === p.p_rubro && n.activo).map((n) => ({
          slug: n.slug, nombre: n.nombre, es_ejemplo: n.es_ejemplo,
          visitas: de(this.visitas, n.id).length, empezados: de(this.registro, n.id, ['empezo_pedido']).length,
          pedidos: de(this.pedidos, n.id).length, errores: de(this.registro, n.id, ['error', 'pedido_fallido']).length,
          ultimo_pedido: ultimo(de(this.pedidos, n.id)), ultimo_ingreso: ultimo(de(this.registro, n.id, ['entro_panel'])),
          ultimo_cambio: ultimo(de(this.historial, n.id)),
        })),
        zonas: [{ zona: 'Wilde, Buenos Aires', cantidad: this.visitas.length }],
        visitas: [...this.visitas].reverse().map((v) => ({
          ciudad: null, region: null, pais: 'AR', lat: null, lon: null, ...v, negocio: this.negocios.find((n) => n.id === v.negocio_id)?.nombre,
        })),
        registro: [...this.registro].reverse().map((r) => ({ ...r, ciudad: 'Wilde', negocio: this.negocios.find((n) => n.id === r.negocio_id)?.nombre })),
      });
    }
    if (nombre === 'actividad_programador') {
      if (!this.programadores.includes(l.usuario)) return sinPermiso('Sin permiso.');
      const comun = (f: Fila) => ({
        ciudad: null, region: null, pais: 'AR', lat: null, lon: null, detalle: '', origen: '', ...f,
        fecha: p.p_agrupar ? String(f.creado_en).slice(0, 10) : f.creado_en,
        negocio: this.negocios.find((n) => n.id === f.negocio_id)?.nombre, equipo: f.celular ? 'celular' : 'computadora',
      });
      const todas: Fila[] = [
        ...this.visitas.map((v) => comun({ ...v, que: 'visita', pantalla: v.ruta })),
        ...(p.p_solo_visitas ? [] : this.registro.map((r) => comun({ ...r, que: r.tipo }))),
      ].reverse();
      const cortas = todas.map((f) => Object.fromEntries(p.p_columnas.map((c: string) => [c, f[c] ?? null])));
      if (!p.p_agrupar) return json(200, { total: todas.length, filas: cortas });
      const grupos = new Map<string, Fila>();
      for (const f of cortas) {
        const clave = JSON.stringify(f);
        grupos.set(clave, { ...f, cantidad: (grupos.get(clave)?.cantidad ?? 0) + 1 });
      }
      return json(200, { total: todas.length, filas: [...grupos.values()].sort((a, b) => b.cantidad - a.cantidad) });
    }
    if (nombre === 'resumen') {
      if (!this.esAdmin(l.usuario, p.p_negocio)) return sinPermiso('Solo el dueño del negocio puede ver el resumen.');
      return json(200, this.resumen(p.p_negocio, [7, 15, 30].includes(p.p_dias) ? p.p_dias : 7));
    }
    if (nombre === 'restaurar_version') {
      const h = this.historial.find((x) => x.id === p.p_historial);
      if (!h || !this.esAdmin(l.usuario, h.negocio_id)) return sinPermiso('No se encontró esa versión o no tenés permiso.');
      const tabla = this.tabla(h.tabla);
      const fila = tabla.find((x) => x.id === h.fila_id);
      if (fila) {
        const campos: Record<string, string[]> = {
          items: ['nombre', 'descripcion', 'categoria', 'precio', 'unidad', 'duracion_min', 'detalle', 'foto_url', 'gramos', 'max_gustos'],
          negocios: ['nombre', 'textos', 'preguntas', 'horarios', 'logo_url', 'favicon_url', 'portada_url', 'usar_iniciales', 'color_primario', 'fondo_tipo',
            'fondo_color', 'fondo_imagen_url', 'fondo_imagen_tono', 'fondo_ajuste', 'fondo_suavizado', 'direccion', 'localidad',
            'maps_url', 'telefono', 'whatsapp', 'instagram', 'facebook', 'moneda', 'mostrar_precios'],
          pedidos: ['estado', 'notas', 'fecha', 'hora'],
        };
        const cambios: Fila = {};
        for (const c of campos[h.tabla] ?? []) cambios[c] = h.datos[c];
        this.actualizar(h.tabla, fila, cambios, l.usuario);
      }
      return json(200, null);
    }
    return json(404, { code: 'PGRST202', message: `función no simulada: ${nombre}` });
  }

  private resumen(negocioId: string, dias: number): Fila {
    const dia = (f: Date) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
    const hoy = new Date();
    const serie = Array.from({ length: dias }, (_, i) => {
      const f = new Date(hoy);
      f.setDate(hoy.getDate() - (dias - 1 - i));
      return dia(f);
    });
    const manana = new Date(hoy);
    manana.setDate(hoy.getDate() + 1);
    const v = this.visitas.filter((x) => x.negocio_id === negocioId && serie.includes(dia(new Date(x.creado_en))));
    const p = this.pedidos.filter((x) => x.negocio_id === negocioId && !x.borrado_en && serie.includes(dia(new Date(x.creado_en))));
    const m = this.pedidos.filter(
      (x) => x.negocio_id === negocioId && !x.borrado_en && x.fecha === dia(manana) && !['entregado', 'atendido', 'terminado', 'cancelado'].includes(x.estado),
    );
    const contar = (lista: Fila[], clave: (x: Fila) => string, nombre: string) => {
      const mapa = new Map<string, number>();
      for (const x of lista) mapa.set(clave(x), (mapa.get(clave(x)) ?? 0) + 1);
      return [...mapa.entries()].map(([k, cantidad]) => ({ [nombre]: k, cantidad })).sort((a, b) => b.cantidad - a.cantidad);
    };
    const sumar = (pedidos: Fila[]) => {
      const mapa = new Map<string, { nombre: string; unidad: string; cantidad: number; pedidos: number }>();
      for (const x of pedidos) {
        for (const i of x.items as Fila[]) {
          const clave = `${i.nombre}|${i.unidad ?? ''}`;
          const actual = mapa.get(clave) ?? { nombre: i.nombre, unidad: i.unidad ?? '', cantidad: 0, pedidos: 0 };
          actual.cantidad += Number(i.cantidad ?? 1);
          actual.pedidos += 1;
          mapa.set(clave, actual);
        }
      }
      return [...mapa.values()].sort((a, b) => b.cantidad - a.cantidad);
    };
    return {
      dias, desde: serie[0], hasta: serie[serie.length - 1], manana: dia(manana),
      visitas_total: v.length, visitas_celular: v.filter((x) => x.celular).length,
      visitas_por_dia: serie.map((d) => ({ dia: d, cantidad: v.filter((x) => dia(new Date(x.creado_en)) === d).length })),
      origenes: contar(v, (x) => x.origen, 'origen'),
      paginas: contar(v, (x) => x.ruta, 'ruta'),
      pedidos_total: p.length,
      pedidos_pendientes: this.pedidos.filter((x) => x.negocio_id === negocioId && !x.borrado_en && x.estado === 'pendiente').length,
      monto_estimado: p.reduce((s, x) => s + Number(x.total_estimado ?? 0), 0),
      pedidos_por_dia: serie.map((d) => ({ dia: d, cantidad: p.filter((x) => dia(new Date(x.creado_en)) === d).length })),
      mas_pedidos: sumar(p.filter((x) => x.estado !== 'cancelado')).map(({ nombre, cantidad }) => ({ nombre, cantidad })),
      gustos_mas_pedidos: contar(p.filter((x) => x.estado !== 'cancelado').flatMap((x) => (x.items as Fila[]).flatMap((i) => Array(i.cantidad).fill(i.gustos ?? []).flat().map((g: string) => ({ g })))), (x) => x.g, 'nombre'),
      para_manana: sumar(m),
      agenda_manana: m.map((x) => ({
        id: x.id, nombre: x.nombre, telefono: x.telefono, hora: x.hora, estado: x.estado, notas: x.notas,
        detalle: (x.items as Fila[]).map((i) => i.nombre).join(', '),
      })),
      tasa: v.length ? Math.round((p.length / v.length) * 1000) / 10 : 0,
    };
  }

  // ----- Tablas (PostgREST) -----

  private tabla(nombre: string): Fila[] {
    const tablas: Record<string, Fila[]> = {
      modulos: this.modulos, rubros: this.rubros, negocios: this.negocios, items: this.items,
      pedidos: this.pedidos, visitas: this.visitas, historial: this.historial, administradores: this.administradores,
      registro: this.registro,
    };
    if (!tablas[nombre]) throw new Error(`tabla no simulada: ${nombre}`);
    return tablas[nombre];
  }

  /** Filtros de PostgREST: col=eq.valor, col=is.null, col=is.true... */
  private filtrar(filas: Fila[], consulta: Record<string, string>): Fila[] {
    let resultado = filas;
    for (const [columna, condicion] of Object.entries(consulta)) {
      if (['select', 'order', 'limit', 'offset', 'columns'].includes(columna)) continue;
      const corte = condicion.indexOf('.');
      const operador = condicion.slice(0, corte);
      const valor = condicion.slice(corte + 1);
      resultado = resultado.filter((f) => {
        const actual = f[columna];
        if (operador === 'eq') return String(actual) === valor;
        if (operador === 'is') return valor === 'null' ? actual === null || actual === undefined : String(actual) === valor;
        throw new Error(`filtro no simulado: ${columna}=${condicion}`);
      });
    }
    return resultado;
  }

  private ordenar(filas: Fila[], orden: string | undefined, limite: string | undefined): Fila[] {
    const copia = [...filas];
    if (orden) {
      const criterios = orden.split(',').map((c) => ({ columna: c.split('.')[0], baja: c.includes('.desc') }));
      copia.sort((a, b) => {
        for (const c of criterios) {
          const x = a[c.columna];
          const y = b[c.columna];
          if (x === y) continue;
          const mayor = x > y ? 1 : -1;
          return c.baja ? -mayor : mayor;
        }
        return 0;
      });
    }
    return limite ? copia.slice(0, Number(limite)) : copia;
  }

  /** Lo que deja ver la política de lectura de cada tabla. */
  private visibles(tabla: string, usuario: string | null): Fila[] | null {
    const filas = this.tabla(tabla);
    switch (tabla) {
      case 'modulos':
      case 'rubros':
        return filas;
      case 'negocios':
        return filas.filter((n) => (n.activo && !n.borrado_en) || this.esAdmin(usuario, n.id));
      case 'items':
        return filas.filter((i) => (i.activo && !i.borrado_en) || this.esAdmin(usuario, i.negocio_id));
      case 'pedidos':
      case 'historial':
        return usuario ? filas.filter((f) => this.esAdmin(usuario, f.negocio_id)) : null; // anon: sin permiso
      case 'administradores':
        return usuario ? filas.filter((a) => a.user_id === usuario) : null;
      default:
        return null; // visitas: nadie las lee directo
    }
  }

  /** UPDATE con el trigger de historial (ignora cambios de orden/destacado). */
  private actualizar(tabla: string, fila: Fila, cambios: Fila, autor: string | null): void {
    const ignorar = ['orden', 'destacado', 'actualizado_en'];
    const anterior = structuredClone(fila);
    Object.assign(fila, cambios, { actualizado_en: new Date().toISOString() });
    const cambio = Object.keys(fila).some((k) => !ignorar.includes(k) && JSON.stringify(fila[k]) !== JSON.stringify(anterior[k]));
    if (!cambio) return;
    const accion = !anterior.borrado_en && fila.borrado_en ? 'borrado' : anterior.borrado_en && !fila.borrado_en ? 'recuperado' : 'edicion';
    this.historial.push({
      id: this.idHistorial++, negocio_id: anterior.negocio_id ?? anterior.id, tabla, fila_id: anterior.id,
      accion, datos: anterior, autor, creado_en: new Date().toISOString(),
    });
  }

  private atenderTabla(
    ruta: Route, pedido: Request, l: Llamada, cors: Record<string, string>,
    json: (s: number, c: unknown) => Promise<void>, sinPermiso: (m?: string) => Promise<void>,
  ): Promise<void> {
    const tabla = l.ruta.replace('/rest/v1/', '');
    const devolver = (pedido.headers()['prefer'] ?? '').includes('return=representation');
    const vacio = (status: number) => ruta.fulfill({ status, headers: cors });

    if (l.metodo === 'GET') {
      const visibles = this.visibles(tabla, l.usuario);
      if (!visibles) return sinPermiso(`permission denied for table ${tabla}`);
      return json(200, this.ordenar(this.filtrar(visibles, l.consulta), l.consulta['order'], l.consulta['limit']));
    }

    if (l.metodo === 'POST') {
      const fila = { ...(Array.isArray(l.cuerpo) ? l.cuerpo[0] : l.cuerpo) } as Fila;
      const ahora = new Date().toISOString();

      if (tabla === 'pedidos') {
        if (this.fallarPedidos) return json(500, { message: 'falla simulada al guardar' });
        const negocio = this.negocios.find((n) => n.id === fila.negocio_id && n.activo && !n.borrado_en);
        const modulo = negocio ? this.moduloDe(negocio.slug) : null;
        // Como la política: siempre pendiente y del tipo del módulo; y el público no puede leer lo que inserta.
        if (!modulo || 'estado' in fila || 'id' in fila || fila.tipo !== modulo.tipo_solicitud) return sinPermiso('new row violates row-level security policy');
        if (devolver && !this.esAdmin(l.usuario, fila.negocio_id)) return sinPermiso('permission denied for table pedidos');
        const completa = { id: randomUUID(), estado: 'pendiente', borrado_en: null, creado_en: ahora, actualizado_en: ahora, ...fila };
        this.pedidos.push(completa);
        this.eventos.push(`guardado:${fila.tipo}`);
        return devolver ? json(201, [completa]) : vacio(201);
      }

      if (tabla === 'visitas') {
        const permitidas = ['negocio_id', 'ruta', 'origen', 'celular', 'ciudad', 'region', 'lat', 'lon'];
        const negocio = this.negocios.find((n) => n.id === fila.negocio_id && n.activo && !n.borrado_en);
        if (!negocio || String(fila.ruta).includes('/admin') || Object.keys(fila).some((k) => !permitidas.includes(k)) || devolver) {
          return sinPermiso('new row violates row-level security policy');
        }
        this.visitas.push({ id: this.idVisita++, creado_en: ahora, origen: 'Directo', celular: false, ...fila });
        this.eventos.push(`visita:${fila.ruta}`);
        return vacio(201);
      }

      if (tabla === 'registro') {
        const permitidas = ['negocio_id', 'tipo', 'detalle', 'pantalla', 'celular', 'ciudad', 'region', 'lat', 'lon'];
        if (devolver || Object.keys(fila).some((k) => !permitidas.includes(k)) || (fila.tipo === 'entro_panel' && !this.esAdmin(l.usuario, fila.negocio_id))) {
          return sinPermiso('new row violates row-level security policy');
        }
        this.registro.push({ id: this.registro.length + 1, creado_en: ahora, ...fila });
        return vacio(201);
      }

      if (tabla === 'items') {
        if (!this.esAdmin(l.usuario, fila.negocio_id)) return sinPermiso('new row violates row-level security policy');
        const completa = {
          id: randomUUID(), descripcion: '', categoria: '', precio: null, unidad: '', duracion_min: null, detalle: '',
          clase: 'producto', gramos: null, max_gustos: null, alcanza_gramos: null,
          foto_url: null, activo: true, destacado: false, orden: 0, borrado_en: null, creado_en: ahora, actualizado_en: ahora,
          ...fila,
        };
        this.items.push(completa);
        return devolver ? json(201, [completa]) : vacio(201);
      }
      return sinPermiso(`permission denied for table ${tabla}`);
    }

    if (l.metodo === 'PATCH') {
      if (!['items', 'negocios', 'pedidos'].includes(tabla)) return sinPermiso(`permission denied for table ${tabla}`);
      // Columnas que el dueño no puede tocar (grants por columna).
      const prohibidas: Record<string, string[]> = {
        negocios: ['id', 'slug', 'rubro_id', 'activo', 'es_ejemplo', 'borrado_en', 'zona_horaria'],
        items: ['id', 'negocio_id', 'clase'],
        pedidos: ['id', 'negocio_id', 'tipo', 'nombre', 'telefono', 'items', 'total_estimado'],
      };
      if (Object.keys(l.cuerpo ?? {}).some((k) => prohibidas[tabla].includes(k))) return sinPermiso(`permission denied for table ${tabla}`);
      const filas = this.filtrar(this.tabla(tabla), l.consulta).filter((f) => this.esAdmin(l.usuario, f.negocio_id ?? f.id));
      for (const fila of filas) this.actualizar(tabla, fila, l.cuerpo ?? {}, l.usuario);
      return devolver ? json(200, filas) : vacio(204);
    }

    return sinPermiso();
  }
}
