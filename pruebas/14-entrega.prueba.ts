// ENTREGA: todo lo de una heladería en un .zip con carpetas, para dárselo al dueño.
import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nombreDeArchivo } from '../src/app/programador/entrega';
import { imagenPng, ingresar, preparar } from './ayudas';
import { BUCKET, SUPABASE } from './simulador';

const WEBP = 'UklGRkwAAABXRUJQVlA4IEAAAADQAwCdASpAADAAPm02mEkkIyKhIqgAgA2JZwB2APwAACo0xjh8GYAA/utkX//52DYl2vHP//4hno9S4AAAAAAA';

/** Abre el zip con una herramienta de afuera, para no creerle al código propio. */
const LEER = `
import sys, json, zipfile, io, struct
z = zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None
def hoja(nombre):
    import xml.etree.ElementTree as E
    ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
    x = zipfile.ZipFile(io.BytesIO(z.read(nombre))); assert x.testzip() is None
    for parte in x.namelist(): E.fromstring(x.read(parte))
    return [[(c.get('t') or 'n', ''.join(c.itertext())) for c in f] for f in E.fromstring(x.read('xl/worksheets/sheet1.xml')).iter(ns + 'row')]
raiz = z.namelist()[0].split('/')[0]
print(json.dumps({'nombres': z.namelist(), 'menu': hoja(raiz + '/Menu.xlsx'), 'pedidos': hoja(raiz + '/Pedidos.xlsx'),
  'leeme': z.read(raiz + '/LEEME.txt').decode('utf-8-sig'), 'datos': z.read(raiz + '/Datos del negocio.txt').decode('utf-8-sig'),
  'respaldo': json.loads(z.read(raiz + '/Copia completa/respaldo.json')),
  'inicios': {n: z.read(n)[:3].hex() for n in z.namelist() if '/Fotos/' in n}}))
`;

test('los nombres de archivo sirven en cualquier compu', () => {
  expect(nombreDeArchivo('Jamón & "morrón" / ¿chica?')).toBe('Jamón morrón chica');
  expect(nombreDeArchivo('../../etc')).toBe('etc');
  expect(nombreDeArchivo('***')).toBe('sin nombre');
});

test('descargar todo: carpetas, fotos, planillas y copia completa', async ({ page }) => {
  const sim = await preparar(page);
  const yo = sim.crearUsuario('programador@ejemplo.test', 'heladeria');
  sim.programadores.push(yo.id);
  const n = sim.negocio('heladeria');
  const [muzza, fuga, napo] = sim.itemsDe('heladeria');
  const publica = (ruta: string) => `${SUPABASE}/storage/v1/object/public/${BUCKET}/${ruta}`;
  const foto = (ruta: string) => {
    sim.archivos.set(ruta, { cuerpo: imagenPng(40, 30, [214, 150, 60]), tipo: 'image/png' });
    return publica(ruta);
  };
  muzza.foto_url = foto(`${n.id}/items/a.png`);
  // Como las sube el panel: en WebP. Tiene que salir en JPG.
  sim.archivos.set(`${n.id}/items/w.webp`, { cuerpo: Buffer.from(WEBP, 'base64'), tipo: 'image/webp' });
  fuga.foto_url = publica(`${n.id}/items/w.webp`);
  napo.foto_url = publica(`${n.id}/items/perdida.png`); // esta no existe
  n.portada_url = foto(`${n.id}/portada/c.png`);
  sim.agregarPedido('heladeria', {
    nombre: '=HYPERLINK("x")', telefono: '+541155550000', total_estimado: 17000, modalidad: 'envio', direccion: 'Calle Falsa 123',
    items: [{ item_id: muzza.id, nombre: muzza.nombre, unidad: 'grande', precio: 17000, cantidad: 1 }],
  });

  await ingresar(page, sim, 'heladeria', yo.email);
  await page.goto('/programador');
  const fila = page.locator('[data-prueba="negocios"] tbody tr').filter({ hasText: n.nombre }).first();
  const [bajada] = await Promise.all([page.waitForEvent('download'), fila.getByRole('button', { name: 'Descargar todo' }).click()]);
  expect(bajada.suggestedFilename()).toMatch(/^Tu Heladeria demo - \d{4}-\d{2}-\d{2}\.zip$/);
  await expect(page.locator('[data-prueba="entrega"]')).toContainText('3 fotos');
  await expect(page.locator('[data-prueba="entrega"]')).toContainText('Faltó 1 foto');

  const zip = join(mkdtempSync(join(tmpdir(), 'entrega-')), 'entrega.zip');
  await bajada.saveAs(zip);
  if (process.env['GUARDAR_ZIP']) await bajada.saveAs(process.env['GUARDAR_ZIP']);
  const z = JSON.parse(execFileSync('python3', ['-I', '-c', LEER, zip], { encoding: 'utf8' }));
  const raiz = 'Tu Heladería demo';
  for (const esperado of [`Fotos/Menu/${nombreDeArchivo(muzza.nombre)}.png`, 'Fotos/Local/Foto grande del inicio.png', 'Menu.xlsx', 'Pedidos.xlsx', 'LEEME.txt']) {
    expect(z.nombres).toContain(`${raiz}/${esperado}`);
  }
  expect(z.inicios[`${raiz}/Fotos/Menu/${nombreDeArchivo(muzza.nombre)}.png`]).toBe('89504e'); // PNG de verdad
  expect(z.inicios[`${raiz}/Fotos/Menu/${nombreDeArchivo(fuga.nombre)}.jpg`]).toBe('ffd8ff'); // JPG de verdad
  expect(z.menu).toHaveLength(sim.items.filter((i) => i.negocio_id === n.id).length + 1);
  // El teléfono y la fórmula quedan como texto.
  expect(z.pedidos[1]).toContainEqual(['inlineStr', '+541155550000']);
  expect(z.pedidos[1]).toContainEqual(['inlineStr', '=HYPERLINK("x")']);
  expect(z.pedidos[1]).toContainEqual(['n', '17000']);
  expect(z.datos).toContain('HORARIOS');
  expect(z.leeme).toContain(`Fotos/Menu/${nombreDeArchivo(napo.nombre)}`);
  expect(z.respaldo.formato).toBe('plataforma-negocios');
  expect(z.respaldo.pedidos).toHaveLength(1);
});

test('un dueño no puede pedir la entrega, ni siquiera de su negocio', async ({ page }) => {
  const sim = await preparar(page);
  await ingresar(page, sim, 'heladeria');
  await page.goto('/programador');
  await expect(page.getByText('Es solo para el programador')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Descargar todo' })).toHaveCount(0);
});
