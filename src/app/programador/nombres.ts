import { TipoRegistro } from '../nucleo/modelos';

/** Cómo se muestra cada tipo de anotación. */
export const NOMBRES: Record<TipoRegistro, string> = {
  empezo_pedido: 'Empezó un pedido',
  pedido_fallido: 'Pedido que no se guardó',
  error: 'Error',
  entro_panel: 'El dueño entró al panel',
  entrega: 'Descargaste todos los datos',
};
