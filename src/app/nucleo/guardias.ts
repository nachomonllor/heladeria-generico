import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NegocioActual, baseDe, slugDeRuta } from './negocio-actual';
import { Autenticacion, Repositorio } from './repositorio';

/**
 * Deja pasar al panel solo al dueño de ESE negocio.
 * Estar logueado no alcanza: el proyecto de Supabase comparte usuarios con
 * otras apps, así que se pregunta a la base si administra este negocio.
 * (La protección real está en las políticas RLS; esto es para la pantalla.)
 */
export const guardiaAdmin: CanActivateFn = async (ruta) => {
  const auth = inject(Autenticacion);
  const repo = inject(Repositorio);
  const actual = inject(NegocioActual);
  const router = inject(Router);

  const slug = slugDeRuta(ruta);
  const ingresar = `${baseDe(slug)}/admin/ingresar`;

  await auth.listo();
  if (!auth.usuario()) return router.parseUrl(ingresar);

  const completo = await actual.cargar(slug);
  if (!completo) return router.parseUrl(ingresar);

  const esDueno = await repo.esAdmin(completo.negocio.id);
  return esDueno ? true : router.parseUrl(`${ingresar}?motivo=sin-permiso`);
};
