// Servidor estático mínimo para las pruebas end-to-end.
// Sirve el resultado de `ng build` (dist/heladeria-generico/browser) y, igual
// que Firebase Hosting, devuelve index.html para cualquier ruta que no sea un
// archivo (rewrite de SPA).
//
//   node pruebas/servidor.mjs          -> http://localhost:4321
//   PUERTO=5000 node pruebas/servidor.mjs
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../dist/heladeria-generico/browser', import.meta.url));
const puerto = Number(process.env.PUERTO ?? 4321);

const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

createServer(async (pedido, respuesta) => {
  try {
    const ruta = decodeURIComponent(new URL(pedido.url ?? '/', 'http://localhost').pathname);
    let archivo = join(raiz, normalize(ruta));
    // Nunca salir de la carpeta del build.
    if (!archivo.startsWith(raiz)) archivo = join(raiz, 'index.html');
    const info = await stat(archivo).catch(() => null);
    if (!info || info.isDirectory()) archivo = join(raiz, 'index.html');
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, {
      'content-type': tipos[extname(archivo)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    respuesta.end(contenido);
  } catch (error) {
    respuesta.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    respuesta.end(`No se pudo servir el archivo. ¿Corriste "npx ng build"?\n${error}`);
  }
}).listen(puerto, () => {
  console.log(`Sirviendo ${raiz} en http://localhost:${puerto}`);
});
