import { tr } from '../idiomas/idioma';
// Respaldo completo de un negocio en un archivo JSON (incluye la papelera).
import { CAMPOS_EDITABLES_ITEM, CAMPOS_EDITABLES_NEGOCIO, Item, Negocio, Respaldo } from '../nucleo/modelos';
import { Repositorio } from '../nucleo/repositorio';
import { descargarArchivo, hoy } from '../nucleo/utilidades';

/** Junta todo lo del negocio: datos, ítems, pedidos e historial. */
export async function generarRespaldo(repo: Repositorio, negocio: Negocio): Promise<Respaldo> {
  const [items, pedidos, historial] = await Promise.all([
    repo.listarItemsAdmin(negocio.id),
    repo.listarPedidos(negocio.id),
    repo.listarHistorial(negocio.id),
  ]);
  return { formato: 'plataforma-negocios', version: 1, generado_en: new Date().toISOString(), negocio, items, pedidos, historial };
}

/** Genera el respaldo y lo baja al dispositivo. Devuelve el nombre del archivo. */
export async function descargarRespaldo(repo: Repositorio, negocio: Negocio): Promise<string> {
  const respaldo = await generarRespaldo(repo, negocio);
  const nombre = `respaldo-${negocio.slug}-${hoy()}.json`;
  descargarArchivo(nombre, JSON.stringify(respaldo, null, 2));
  return nombre;
}

/** Lee un archivo de respaldo y verifica que sea de esta plataforma. */
export function leerRespaldo(texto: string): Respaldo {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error(tr('Ese archivo no es un respaldo válido.'));
  }
  const r = datos as Partial<Respaldo>;
  if (r?.formato !== 'plataforma-negocios' || !r.negocio || !Array.isArray(r.items)) {
    throw new Error(tr('Ese archivo no es un respaldo de esta página.'));
  }
  return r as Respaldo;
}

/** Copia solo los campos permitidos de un objeto. */
function soloCampos<T extends object>(origen: T, campos: readonly (keyof T)[]): Partial<T> {
  const copia: Partial<T> = {};
  for (const campo of campos) if (campo in origen) copia[campo] = origen[campo];
  return copia;
}

/**
 * Restaura un respaldo sobre el negocio actual:
 * - Los datos del negocio vuelven a como estaban en el respaldo.
 * - Cada ítem del respaldo se actualiza (o se vuelve a crear si no existe),
 *   respetando si estaba o no en la papelera.
 * - Los pedidos no se tocan: nunca se borran, así que no hace falta.
 * Como todo son UPDATE/INSERT, las versiones actuales quedan en el historial.
 */
export async function restaurarRespaldo(repo: Repositorio, negocio: Negocio, respaldo: Respaldo): Promise<{ actualizados: number; creados: number }> {
  if (respaldo.negocio.id !== negocio.id) {
    throw new Error(tr('Ese respaldo es de otro negocio.'));
  }
  await repo.actualizarNegocio(negocio.id, soloCampos(respaldo.negocio, CAMPOS_EDITABLES_NEGOCIO));

  const existentes = new Set((await repo.listarItemsAdmin(negocio.id)).map((i) => i.id));
  let actualizados = 0;
  let creados = 0;
  for (const item of respaldo.items as Item[]) {
    const datos = soloCampos(item, CAMPOS_EDITABLES_ITEM);
    if (existentes.has(item.id)) {
      await repo.actualizarItem(item.id, datos);
      actualizados++;
    } else {
      await repo.crearItem({ ...datos, id: item.id, negocio_id: negocio.id, nombre: item.nombre, clase: item.clase });
      creados++;
    }
  }
  return { actualizados, creados };
}
