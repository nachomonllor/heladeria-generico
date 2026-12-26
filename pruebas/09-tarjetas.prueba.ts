import { expect, test } from '@playwright/test';
import { preparar } from './ayudas';

test('en pantalla grande, el botón "Agregar" queda a la misma altura en todas las tarjetas', async ({ page }) => {
  const sim = await preparar(page);
  await page.setViewportSize({ width: 1659, height: 960 });
  for (const item of sim.itemsDe('heladeria').slice(0, 4)) item.destacado = true;
  await page.goto('/');
  const botones = page.locator('.item').getByRole('button', { name: 'Agregar', exact: true });
  await expect(botones).toHaveCount(4);
  const lugares = await botones.evaluateAll((lista) =>
    lista.map((b) => {
      const boton = b.getBoundingClientRect();
      const tarjeta = b.closest('.item')!.getBoundingClientRect();
      return { arriba: Math.round(boton.top), derecha: Math.round(tarjeta.right - boton.right) };
    }),
  );
  for (const lugar of lugares) {
    expect(Math.abs(lugar.arriba - lugares[0].arriba)).toBeLessThanOrEqual(1);
    expect(Math.abs(lugar.derecha - lugares[0].derecha)).toBeLessThanOrEqual(1);
  }
  await page.screenshot({ path: 'pruebas/capturas/tarjetas.png' });
});
