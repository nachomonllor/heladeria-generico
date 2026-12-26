import { defineConfig } from '@playwright/test';
import base from '../playwright.config';

/** Arma public/manual.pdf:  npx ng build && npm run manual && npx ng build */
export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: 'generar.prueba.ts',
  outputDir: '../pruebas/resultado/manual',
  reporter: 'list',
  timeout: 90_000,
  use: { ...base.use, deviceScaleFactor: 2.5 },
  webServer: { command: 'node pruebas/servidor.mjs', cwd: '..', url: 'http://localhost:4321', reuseExistingServer: true },
});
