import { Routes } from '@angular/router';
import { environment } from '../environments/environment';
import { Clase } from './nucleo/modelos';
import { guardiaAdmin } from './nucleo/guardias';
import { NoEncontrado } from './publico/no-encontrado/no-encontrado';
import { PaginaCatalogo } from './publico/pagina-catalogo/pagina-catalogo';
import { PaginaContacto } from './publico/pagina-contacto/pagina-contacto';
import { PaginaInicio } from './publico/pagina-inicio/pagina-inicio';
import { PaginaPedir } from './publico/pagina-pedir/pagina-pedir';
import { Sitio } from './publico/sitio/sitio';

/** Gustos, tamaños y otros productos usan la misma lista y la misma ficha. */
function rutasDeLista(path: string, clase: Clase): Routes {
  return [
    { path, data: { clase }, loadComponent: () => import('./admin/admin-items/admin-items').then((m) => m.AdminItems) },
    { path: `${path}/:id`, data: { clase }, loadComponent: () => import('./admin/admin-item-ficha/admin-item-ficha').then((m) => m.AdminItemFicha) },
  ];
}

/**
 * Rutas de UNA heladería.
 * El panel se carga aparte (lazy) para que el sitio público pese menos.
 */
const rutasDeNegocio: Routes = [
  {
    path: '',
    component: Sitio,
    children: [
      { path: '', component: PaginaInicio },
      { path: 'catalogo', component: PaginaCatalogo },
      { path: 'pedir', component: PaginaPedir },
      { path: 'contacto', component: PaginaContacto },
    ],
  },
  {
    path: 'admin/ingresar',
    loadComponent: () => import('./admin/ingresar/ingresar').then((m) => m.Ingresar),
  },
  {
    path: 'admin',
    loadComponent: () => import('./admin/panel/panel').then((m) => m.Panel),
    canActivate: [guardiaAdmin],
    children: [
      { path: '', loadComponent: () => import('./admin/admin-pedidos/admin-pedidos').then((m) => m.AdminPedidos) },
      ...rutasDeLista('gustos', 'gusto'),
      ...rutasDeLista('tamanos', 'tamano'),
      ...rutasDeLista('items', 'producto'),
      { path: 'negocio', loadComponent: () => import('./admin/admin-negocio/admin-negocio').then((m) => m.AdminNegocio) },
      { path: 'apariencia', loadComponent: () => import('./admin/admin-apariencia/admin-apariencia').then((m) => m.AdminApariencia) },
      { path: 'resumen', loadComponent: () => import('./admin/admin-resumen/admin-resumen').then((m) => m.AdminResumen) },
      { path: 'ajustes', loadComponent: () => import('./admin/admin-ajustes/admin-ajustes').then((m) => m.AdminAjustes) },
      { path: 'idioma', loadComponent: () => import('./admin/admin-idioma/admin-idioma').then((m) => m.AdminIdioma) },
      { path: 'ayuda', loadComponent: () => import('./admin/admin-ayuda/admin-ayuda').then((m) => m.AdminAyuda) },
    ],
  },
];

/**
 * - La heladería principal (environment.negocioPrincipal) vive en la raíz.
 * - Cualquier otra heladería de la base vive en /<slug>, con el mismo deploy.
 * Por eso un slug no puede llamarse catalogo, pedir, contacto, admin ni programador.
 */
export const routes: Routes = [
  // /heladeria y /heladeria/catalogo llevan a la raíz: una sola dirección por página.
  { path: environment.negocioPrincipal, redirectTo: '' },
  // Uso y errores de todas las páginas. La base solo le contesta al programador.
  { path: 'programador', loadComponent: () => import('./programador/programador').then((m) => m.Programador) },
  ...rutasDeNegocio,
  { path: ':slug', children: rutasDeNegocio },
  { path: '**', component: NoEncontrado },
];
