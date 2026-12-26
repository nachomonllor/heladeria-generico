// ESTRUCTURA DEL CÓDIGO (no usa el navegador): reglas del proyecto que se
// verifican leyendo los archivos.
import { expect, test } from '@playwright/test';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

const fuentes = archivos('src/app').filter((f) => f.endsWith('.ts'));
const componentes = fuentes.filter((f) => /@Component\(/.test(readFileSync(f, 'utf8')));

test('cada componente tiene sus archivos .ts, .html y .scss separados (sin template ni estilos inline)', () => {
  expect(componentes.length).toBeGreaterThanOrEqual(19);
  for (const archivo of componentes) {
    const codigo = readFileSync(archivo, 'utf8');
    expect(codigo, `${archivo}: template inline`).not.toMatch(/^\s*template\s*:/m);
    expect(codigo, `${archivo}: estilos inline`).not.toMatch(/^\s*styles\s*:/m);
    expect(codigo, `${archivo}: falta templateUrl`).toMatch(/templateUrl:\s*'\.\/[\w-]+\.html'/);
    expect(codigo, `${archivo}: falta styleUrl`).toMatch(/styleUrl:\s*'\.\/[\w-]+\.scss'/);
    expect(existsSync(archivo.replace(/\.ts$/, '.html')), `${archivo}: falta el .html`).toBe(true);
    expect(existsSync(archivo.replace(/\.ts$/, '.scss')), `${archivo}: falta el .scss`).toBe(true);
    // Standalone: en Angular actual es el valor por defecto; nadie lo apaga ni usa NgModule.
    expect(codigo).not.toMatch(/standalone:\s*false|@NgModule/);
  }
});

test('los componentes no hablan directo con Supabase: todo pasa por el repositorio', () => {
  const permitidos = ['repositorio-supabase.ts'];
  for (const archivo of fuentes) {
    if (permitidos.some((p) => archivo.endsWith(p))) continue;
    expect(readFileSync(archivo, 'utf8'), `${archivo} importa supabase-js`).not.toMatch(/@supabase\/supabase-js|ClienteSupabase/);
  }
  const config = readFileSync('src/app/app.config.ts', 'utf8');
  expect(config).toMatch(/provide:\s*Repositorio,\s*useClass:\s*RepositorioSupabase/);
});

test('la configuración vive en src/environments y angular.json la reemplaza en desarrollo', () => {
  for (const archivo of ['src/environments/environment.ts', 'src/environments/environment.development.ts']) {
    const codigo = readFileSync(archivo, 'utf8');
    for (const clave of ['url:', 'clave:', 'esquema:', 'bucket:', 'negocioPrincipal:', 'rubro:']) expect(codigo, `${archivo}: falta ${clave}`).toContain(clave);
    expect(codigo).toContain("esquema: 'plataforma_negocios'");
  }
  const angular = JSON.parse(readFileSync('angular.json', 'utf8'));
  const desarrollo = angular.projects['heladeria-generico'].architect.build.configurations.development;
  expect(desarrollo.fileReplacements).toEqual([
    { replace: 'src/environments/environment.ts', with: 'src/environments/environment.development.ts' },
  ]);
});

test('firebase.json publica dist/heladeria-generico/browser con rewrite de SPA', () => {
  const firebase = JSON.parse(readFileSync('firebase.json', 'utf8'));
  expect(firebase.hosting.public).toBe('dist/heladeria-generico/browser');
  expect(firebase.hosting.rewrites).toEqual([{ source: '**', destination: '/index.html' }]);
  expect(existsSync('dist/heladeria-generico/browser/index.html')).toBe(true);
});

test('no hay fotos en el proyecto: los rellenos son dibujos hechos con CSS/SVG', () => {
  const imagenes = [...archivos('src'), ...archivos('public')].filter((f) => /\.(jpe?g|png|webp|gif|avif)$/i.test(f));
  expect(imagenes).toEqual([]);
  const plantillas = archivos('src/app').filter((f) => f.endsWith('.html')).map((f) => readFileSync(f, 'utf8')).join('\n');
  expect(plantillas).not.toMatch(/src="https?:\/\//);
});

test('el SQL del esquema revoca DELETE y tiene el trigger que lo impide en todas las tablas', () => {
  // Sin los comentarios, para mirar solo las sentencias.
  const sql = readFileSync('supabase/esquema.sql', 'utf8').replace(/--.*$/gm, '');
  expect(sql).toContain('revoke all on all tables in schema plataforma_negocios from public, anon, authenticated;');
  const permisos = sql.split(';').filter((sentencia) => /^\s*grant\b/i.test(sentencia));
  expect(permisos.length).toBeGreaterThan(5);
  for (const permiso of permisos) expect(permiso).not.toMatch(/\b(delete|truncate|all)\b/i);
  expect(sql).not.toMatch(/for (delete|all) to/i);
  expect(sql).toMatch(/before delete on plataforma_negocios\.%I for each row execute function plataforma_negocios\.prohibir_borrado\(\)/);
  expect(sql).toContain("array['modulos','rubros','negocios','administradores','items','pedidos','visitas','historial']");
});
