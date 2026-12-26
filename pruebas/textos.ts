// Junta TODOS los textos en español que la página puede mostrar, leyendo el código.
// Con esto se comprueba que a ningún idioma le falte ninguno.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { TEMAS } from '../src/app/admin/admin-ayuda/temas';
import { SECCIONES } from '../src/app/admin/secciones';
import { COLORES_FONDO, COLORES_MARCA } from '../src/app/nucleo/tema';
import { TEXTOS_BASE } from '../src/app/nucleo/utilidades';
import { environment } from '../src/environments/environment';

/** Pedazos de código que no son textos para la gente. */
const NO_SON_TEXTOS = new Set(['/nuevo', 'application/json', 'failed to fetch', 'invalid login credentials', 'negocios', 'texto-', 'imagen', 'gramos', 'respuesta', 'guardar', 'ingresar']);

const APP = join(__dirname, '../src/app');

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((a) =>
    a.isDirectory() ? archivos(join(carpeta, a.name)) : /\.(ts|html)$/.test(a.name) ? [join(carpeta, a.name)] : [],
  );
}

/** Los textos entre comillas simples de un pedazo de código. */
const entreComillas = (codigo: string) => [...codigo.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((m) => m[1]);

export function textosDelCodigo(): string[] {
  const textos = new Set<string>();
  const sumar = (t: string) => {
    if (/\p{L}{2,}/u.test(t) && !NO_SON_TEXTOS.has(t.trim())) textos.add(t.trim());
  };
  for (const archivo of archivos(APP).filter((a) => !/[\\/](programador|idiomas)[\\/]/.test(a))) {
    const codigo = readFileSync(archivo, 'utf8');
    if (archivo.endsWith('.html')) {
      // {{ (a ? 'x' : 'y') | tr }} y [atributo]="'x' | tr: { ... }"
      for (const m of codigo.matchAll(/(\{\{|\]=")((?:(?!\}\}|\]=").)*?)\| tr\b/gs)) {
        const sinCondiciones = m[2].replace(/[!=]==? '[^']*'/g, '').replace(/\w+\('[^']*'\)/g, '').replace(/, '[^']*'\)/g, '');
        entreComillas(sinCondiciones).forEach(sumar);
      }
    } else {
      for (const m of codigo.matchAll(/(?<![\w.])tr\(/g)) {
        // Hasta el paréntesis que cierra, sin mirar adentro de los datos { x: ... }.
        let i = m.index! + 3;
        const desde = i;
        for (let nivel = 1; nivel && i < codigo.length; i++) nivel += codigo[i] === '(' ? 1 : codigo[i] === ')' ? -1 : 0;
        // Un paréntesis dentro del texto engaña a la cuenta: alcanza con leer el primer texto entero.
        const crudo = codigo.slice(desde, Math.max(i, codigo.indexOf("')", desde) + 1));
        entreComillas(crudo.split(/, \{/)[0].replace(/[!=]==? '[^']*'/g, '')).forEach(sumar);
      }
      for (const m of codigo.matchAll(/traducir\([^']*(?:'42501' \}, )?'([^']+)'\)/g)) sumar(m[1]);
    }
  }
  // Listas que se traducen al mostrarlas.
  for (const s of Object.values(SECCIONES)) [s.titulo, s.agregar, s.editar, s.ayuda, s.vacio].forEach(sumar);
  for (const c of [...COLORES_FONDO, ...COLORES_MARCA]) sumar(c.nombre);
  for (const t of TEMAS) if (t.ir) sumar(t.ir.nombre);
  const negocio = readFileSync(join(APP, 'admin/admin-negocio/admin-negocio.ts'), 'utf8');
  for (const m of negocio.matchAll(/(?:etiqueta|nombre): '([^']+)'/g)) sumar(m[1]);
  const apariencia = readFileSync(join(APP, 'admin/admin-apariencia/admin-apariencia.ts'), 'utf8');
  for (const m of apariencia.matchAll(/nombre: '([^']+)', ayuda: '([^']+)'/g)) [m[1], m[2]].forEach(sumar);
  const avisos = readFileSync(join(APP, 'nucleo/avisos.ts'), 'utf8');
  sumar(/porDefecto = '([^']+)'/.exec(avisos)![1]);
  ['Directo', 'Otro sitio'].forEach(sumar);
  if (environment.firma.texto) sumar(environment.firma.texto);
  return [...textos].sort();
}

/** Lo que viene de la base: textos del módulo y del rubro, estados y la heladería de muestra. */
export function textosDeLaBase(): string[] {
  const leer = (nombre: string) => readFileSync(join(__dirname, '../supabase', nombre), 'utf8');
  const heladeria = leer('heladeria.sql');
  const demo = leer('heladeria-demo.sql');
  const textos = new Set<string>(Object.values(TEXTOS_BASE).filter(Boolean));
  const deJson = (json: string) => {
    for (const v of Object.values(JSON.parse(json))) if (typeof v === 'string') textos.add(v);
  };
  const rubro = /'heladeria-gustos', '([^']+)', 'menu', 'helado', \d+, '\{[^']*\}', '(\{[^']*\})'/.exec(heladeria)!;
  textos.add(rubro[1]);
  deJson(rubro[2]);
  // Módulo "menu": textos y estados.
  const esquema = leer('esquema.sql');
  const modulo = esquema.slice(esquema.indexOf("('menu', "));
  const jsons = [...modulo.slice(0, 6000).matchAll(/'([\[{][^']*[\]}])'/g)].slice(0, 4).map((m) => JSON.parse(m[1]));
  for (const j of jsons) {
    if (Array.isArray(j)) j.forEach((e) => textos.add(e.nombre));
    else if (j.menu_items) Object.values(j).forEach((v) => textos.add(String(v)));
  }
  // La muestra: gustos, tamaños, postres, preguntas y pie.
  for (const m of demo.matchAll(/^ {2}\('([^']*)', '([^']*)', '([^']*)', (?:null|\d+), '([^']*)'/gm)) m.slice(1).forEach((t) => textos.add(t));
  for (const m of demo.matchAll(/"(?:pregunta|respuesta|texto_pie)":"([^"]+)"/g)) textos.add(m[1]);
  textos.add('Tu Heladería (demo)');
  return [...textos].filter((t) => /\p{L}{2,}/u.test(t) && !/^\S+ kg$/.test(t)).sort();
}
