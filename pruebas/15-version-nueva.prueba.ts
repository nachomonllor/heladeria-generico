// Se publicó una versión nueva mientras alguien tenía la página abierta.
import { expect, test } from '@playwright/test';
import { preparar } from './ayudas';

/** Como Firebase: un archivo que ya no existe devuelve index.html. */
const VIEJO = { status: 200, contentType: 'text/html', body: '<!doctype html><title>x</title>' };

test('la pantalla se abre igual, con la versión nueva', async ({ page }) => {
  await preparar(page);
  await page.goto('/');
  await expect(page.locator('.sitio')).toBeVisible();
  let publicada = false; // recién la carga siguiente trae la versión nueva
  page.on('framenavigated', () => (publicada = true));
  await page.route('**/chunk-*.js', (ruta) => (publicada ? ruta.continue() : ruta.fulfill(VIEJO)));
  await page.getByRole('link', { name: 'Ingreso del dueño' }).click();
  await expect(page.locator('#email')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/ingresar$/);
});

test('si el archivo falta de verdad, no recarga sin parar', async ({ page }) => {
  await preparar(page);
  await page.goto('/');
  await expect(page.locator('.sitio')).toBeVisible();
  let cargas = 0;
  page.on('load', () => cargas++);
  await page.route('**/chunk-*.js', (ruta) => ruta.fulfill(VIEJO));
  await page.getByRole('link', { name: 'Ingreso del dueño' }).click();
  await page.waitForTimeout(2500);
  expect(cargas).toBe(1);
});
