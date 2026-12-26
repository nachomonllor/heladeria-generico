import { Lengua } from './lengua';
import { Tema } from './temas';

/**
 * Entiende la pregunta SIN inteligencia artificial ni internet: corre en el
 * celular del dueño, no cuesta nada y no manda lo que escribe a ningún lado.
 *
 * 1) Limpia: minúsculas, sin acentos, sin palabras vacías ("el", "como"...).
 * 2) Lleva cada palabra a su raíz: "precios", "precio" -> "preci".
 * 3) Compara con las frases de cada tema tolerando errores de tipeo.
 * 4) Las palabras raras pesan más: "contraseña" dice más que "cambiar".
 *
 * Solo elige entre temas ya escritos: nunca inventa una respuesta.
 * Lo propio de cada idioma (palabras vacías, sinónimos...) está en lengua.ts y traducciones/.
 */

const limpiar = (texto: string) =>
  texto
    .toLowerCase()
    .replace(/ñ/g, '~')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/~/g, 'n')
    .replace(/mercado\s+pago/g, 'mercadopago')
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Cantidad de errores de tipeo entre dos palabras (cuenta "rpecio" como uno solo). */
function errores(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Parecido entre dos raíces: 1 iguales, 0 nada que ver. */
function parecido(a: string, b: string): number {
  if (a === b) return 1;
  const largo = Math.min(a.length, b.length);
  if (largo < 4) return 0;
  // En palabras tan cortas, si cambia la primera letra casi siempre es otra palabra ("jogo" y "logo").
  if (largo === 4 && a[0] !== b[0]) return 0;
  const permitidos = largo >= 7 ? 2 : 1;
  if (Math.abs(a.length - b.length) > permitidos) return 0;
  const e = errores(a, b);
  return e <= permitidos ? 1 - 0.2 * e : 0;
}

export interface Resultado {
  /** El tema que responde, o null si no se entendió la pregunta. */
  tema: Tema | null;
  /** Otros temas posibles, para ofrecer con un toque. */
  otros: Tema[];
}

interface TemaPreparado {
  tema: Tema;
  frases: string[][];
  palabras: string[];
  titulo: string[];
}

/** Prepara el buscador de un idioma, con sus temas y sus palabras. */
export function crearBuscador(temas: Tema[], lengua: Lengua): (pregunta: string) => Resultado {
  const IGUALES_LIMPIAS = new Map(Object.entries(lengua.iguales).map(([de, a]) => [limpiar(de), limpiar(a)]));
  const vacias = new Set(limpiar(lengua.vacias).split(' '));
  const comidas = new Set(limpiar(lengua.comidas).split(' '));

  /** Raíz aproximada: saca plurales y terminaciones comunes del idioma. */
  function raiz(palabra: string): string {
    if (palabra.length <= 4) return palabra.replace(/s$/, '');
    const sin = palabra.replace(lengua.terminaciones, '');
    const base = sin.length >= 4 ? sin : palabra;
    return base.length > 4 ? base.replace(lengua.finales, '') : base;
  }

  function palabrasDe(texto: string): string[] {
    let limpio = limpiar(texto);
    for (const [giro, idea] of lengua.giros) limpio = limpio.replace(giro, idea);
    const todas = limpio.split(' ').filter((p) => p && !vacias.has(p) && !/^\d+$/.test(p));
    return [...new Set(todas.map((p) => (comidas.has(p) ? 'comida' : raiz(IGUALES_LIMPIAS.get(p) ?? p))))];
  }

  const PREPARADOS: TemaPreparado[] = temas.map((tema) => {
    const frases = [tema.titulo, ...tema.frases].map(palabrasDe).filter((f) => f.length);
    return { tema, frases, palabras: [...new Set(frases.flat())], titulo: palabrasDe(tema.titulo) };
  });

  const VOCABULARIO = [...new Set(PREPARADOS.flatMap((p) => p.palabras))];

  /** Palabras que aparecen en cualquier pregunta: suman poco y solas no alcanzan para contestar. */
  const COMUNES = new Set(['comida', ...palabrasDe(lengua.comunes)]);

  /** Una palabra que aparece en pocos temas pesa más. */
  const PESOS = new Map(
    VOCABULARIO.map((v) => [v, Math.log(1 + PREPARADOS.length / PREPARADOS.filter((p) => p.palabras.includes(v)).length) * (COMUNES.has(v) ? 0.5 : 1)]),
  );
  const PESO_DESCONOCIDA = 1.2;

  /** Palabra del vocabulario más cercana a la que se escribió. */
  function reconocer(palabra: string): { palabra: string; seguro: number } | null {
    let mejor: { palabra: string; seguro: number } | null = null;
    for (const v of VOCABULARIO) {
      const p = parecido(palabra, v);
      if (p > (mejor?.seguro ?? 0)) mejor = { palabra: v, seguro: p };
    }
    return mejor;
  }

  return function responder(pregunta: string): Resultado {
    const escritas = palabrasDe(pregunta);
    const conocidas = escritas.map(reconocer);
    const total = conocidas.reduce((s, c) => s + (c ? PESOS.get(c.palabra)! : PESO_DESCONOCIDA), 0);
    if (!total) return { tema: null, otros: [] };

    const puntajes = PREPARADOS.map(({ tema, frases, palabras, titulo }) => {
      // Cuánto de la pregunta aparece en el tema, en cualquier frase.
      let enTema = 0;
      let enTitulo = 0;
      for (const c of conocidas) {
        if (c && palabras.includes(c.palabra)) enTema += PESOS.get(c.palabra)! * c.seguro;
        if (c && titulo.includes(c.palabra)) enTitulo += PESOS.get(c.palabra)! * c.seguro;
      }
      // Y cuánto se parece a UNA frase completa.
      let mejorFrase = 0;
      for (const frase of frases) {
        let comun = 0;
        for (const c of conocidas) if (c && frase.includes(c.palabra)) comun += PESOS.get(c.palabra)! * c.seguro;
        const pesoFrase = frase.reduce((s, p) => s + PESOS.get(p)!, 0);
        mejorFrase = Math.max(mejorFrase, (2 * comun) / (total + pesoFrase));
      }
      return { tema, puntos: 0.35 * (enTema / total) + 0.15 * (enTitulo / total) + 0.5 * mejorFrase };
    }).sort((a, b) => b.puntos - a.puntos);

    // Con palabras comunes solas ("cambiar el limón") no se contesta: se ofrecen opciones.
    const hayDato = conocidas.some((c) => c && !COMUNES.has(c.palabra));
    const mejor = puntajes[0];
    if (mejor.puntos < 0.38 || !hayDato) {
      return { tema: null, otros: puntajes.filter((p) => p.puntos >= 0.2).slice(0, 3).map((p) => p.tema) };
    }
    const otros = puntajes.slice(1).filter((p) => p.puntos >= 0.3 && p.puntos >= mejor.puntos * 0.6);
    return { tema: mejor.tema, otros: otros.slice(0, 2).map((p) => p.tema) };
  };
}
