import { defineConfig } from '@playwright/test';

/**
 * Pruebas end-to-end con Playwright.
 *
 * Corren contra el resultado de `npx ng build`, servido por pruebas/servidor.mjs.
 * Las respuestas de Supabase se simulan con page.route (pruebas/simulador.ts),
 * así que no hace falta internet ni tocan la base real.
 *
 *   npx ng build && npx playwright test
 */
export default defineConfig({
  testDir: './pruebas',
  testMatch: '**/*.prueba.ts',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list'], ['json', { outputFile: 'pruebas/resultado/resultado.json' }]],
  outputDir: 'pruebas/resultado/artefactos',
  use: {
    baseURL: 'http://localhost:4321',
    // Mobile-first: todo se prueba con pantalla de celular.
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    permissions: ['clipboard-read', 'clipboard-write'],
    // Sin desplazamientos animados: los clics no dependen de que termine una animación.
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node pruebas/servidor.mjs',
    url: 'http://localhost:4321',
    reuseExistingServer: true,
    timeout: 20_000,
  },
});
