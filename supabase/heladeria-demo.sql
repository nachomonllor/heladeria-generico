-- Heladería genérica de muestra (slug 'heladeria'). Precios y gustos de ejemplo.
-- El WhatsApp y el dueño son los mismos que los de la pizzería genérica.
do $$
declare
  v_id   uuid;
  v_base plataforma_negocios.negocios;
begin
  select * into strict v_base from plataforma_negocios.negocios where slug = 'pizzeria';
  v_id := plataforma_negocios.alta_negocio('heladeria', 'Tu Heladería (demo)', 'heladeria-gustos');

  update plataforma_negocios.negocios set
    es_ejemplo = true,
    textos = '{"texto_pie":"Pedidos por WhatsApp. Retiro por el local o envío a domicilio."}',
    horarios = '[{"dias":"Lunes a jueves","horas":"13:00 a 00:00"},{"dias":"Viernes y sábados","horas":"13:00 a 01:30"},{"dias":"Domingos y feriados","horas":"12:00 a 00:30"}]',
    preguntas = '[{"pregunta":"¿Hacen envíos?","respuesta":"Sí, en el barrio y alrededores, en envase térmico. El costo depende de la distancia y te lo confirmamos por WhatsApp."},{"pregunta":"¿Cómo se paga?","respuesta":"Efectivo o transferencia al retirar o al recibir el pedido."},{"pregunta":"¿Se puede encargar para más tarde?","respuesta":"Sí. Al hacer el pedido elegí el día y la hora y te lo dejamos listo."}]',
    direccion = 'Calle Ejemplo 123', localidad = v_base.localidad, telefono = v_base.telefono, whatsapp = v_base.whatsapp
  where id = v_id;

  insert into plataforma_negocios.administradores (negocio_id, user_id)
  select v_id, a.user_id from plataforma_negocios.administradores a where a.negocio_id = v_base.id and a.revocado_en is null;

  insert into plataforma_negocios.items (negocio_id, nombre, descripcion, categoria, precio, unidad, clase, gramos, max_gustos, destacado, orden)
  select v_id, x.* from (values
  ('Un cuarto', 'Pote de cuarto kilo.', '', 9000, '¼ kg', 'tamano', 250, 3, true, 20),
  ('Medio kilo', 'Pote de medio kilo.', '', 16000, '½ kg', 'tamano', 500, 4, true, 30),
  ('Un kilo', 'Pote de un kilo.', '', 26000, '1 kg', 'tamano', 1000, 4, true, 40),
  ('Dulce de leche', 'El clásico, bien cremoso.', 'Dulces de leche', null, '', 'gusto', null, null, false, 50),
  ('Dulce de leche granizado', 'Con chips de chocolate.', 'Dulces de leche', null, '', 'gusto', null, null, false, 60),
  ('Súper dulce de leche', 'Con más dulce de leche adentro.', 'Dulces de leche', null, '', 'gusto', null, null, false, 70),
  ('Chocolate', '', 'Chocolates', null, '', 'gusto', null, null, false, 80),
  ('Chocolate amargo', 'Con 70 % de cacao.', 'Chocolates', null, '', 'gusto', null, null, false, 90),
  ('Chocolate con almendras', '', 'Chocolates', null, '', 'gusto', null, null, false, 100),
  ('Chocolate blanco', '', 'Chocolates', null, '', 'gusto', null, null, false, 110),
  ('Crema americana', '', 'Cremas', null, '', 'gusto', null, null, false, 120),
  ('Vainilla', '', 'Cremas', null, '', 'gusto', null, null, false, 130),
  ('Tramontana', 'Crema, dulce de leche y bolitas de chocolate.', 'Cremas', null, '', 'gusto', null, null, false, 140),
  ('Granizado', 'Crema con chips de chocolate.', 'Cremas', null, '', 'gusto', null, null, false, 150),
  ('Menta granizada', '', 'Cremas', null, '', 'gusto', null, null, false, 160),
  ('Sambayón', '', 'Cremas', null, '', 'gusto', null, null, false, 170),
  ('Banana split', 'Banana, dulce de leche y chocolate.', 'Cremas', null, '', 'gusto', null, null, false, 180),
  ('Frutilla a la crema', '', 'Cremas', null, '', 'gusto', null, null, false, 190),
  ('Mascarpone con frutos rojos', '', 'Cremas', null, '', 'gusto', null, null, false, 200),
  ('Limón', 'Al agua.', 'Frutales al agua', null, '', 'gusto', null, null, false, 210),
  ('Frutilla', 'Al agua.', 'Frutales al agua', null, '', 'gusto', null, null, false, 220),
  ('Maracuyá', 'Al agua.', 'Frutales al agua', null, '', 'gusto', null, null, false, 230),
  ('Ananá', 'Al agua.', 'Frutales al agua', null, '', 'gusto', null, null, false, 240),
  ('Torta helada', 'Dulce de leche, chocolate y almendras. Para 8 porciones.', 'Postres', 32000, 'unidad', 'producto', null, null, true, 250),
  ('Bombón helado', 'Crema americana bañada en chocolate.', 'Postres', 3500, 'unidad', 'producto', null, null, true, 260),
  ('Bombón suizo', 'Con corazón de dulce de leche.', 'Postres', 5500, 'unidad', 'producto', null, null, true, 270),
  ('Cucuruchos para llevar', 'Bolsa de 6, sin helado.', 'Extras', 3000, 'bolsa de 6', 'producto', null, null, false, 280),
  ('Salsa de chocolate', '', 'Extras', 3500, 'frasco', 'producto', null, null, false, 290)
  ) as x(nombre, descripcion, categoria, precio, unidad, clase, gramos, max_gustos, destacado, orden);
end;
$$;
