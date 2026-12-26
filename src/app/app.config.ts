import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling, withNavigationErrorHandler } from '@angular/router';
import { routes } from './app.routes';
import { ErroresAnotados } from './nucleo/registro';
import { Autenticacion, Repositorio } from './nucleo/repositorio';
import { AutenticacionSupabase, RepositorioSupabase } from './nucleo/repositorio-supabase';
import { recuperarNavegacion } from './nucleo/version-nueva';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withNavigationErrorHandler(recuperarNavegacion),
    ),
    // Único lugar donde se decide con qué se guardan los datos.
    // Para cambiar de backend: otra clase que extienda Repositorio y listo.
    { provide: Repositorio, useClass: RepositorioSupabase },
    { provide: Autenticacion, useClass: AutenticacionSupabase },
    { provide: ErrorHandler, useClass: ErroresAnotados },
  ],
};
