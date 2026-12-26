-- Crea la página de muestra de una heladería, copiando los gustos, los tamaños, los horarios, las
-- preguntas y los colores de la genérica ('heladeria').
-- Cambiá los 4 datos de abajo y corré todo en Supabase > SQL Editor.
-- Queda en https://<tu-sitio>.web.app/<slug>, sin compilar ni deployar nada.
do $$
declare
  v_slug      text := 'heladeria-don-carlos';   -- minúsculas, números y guiones
  v_nombre    text := 'Heladería Don Carlos';
  v_direccion text := 'Av. Siempreviva 100';
  v_localidad text := 'Wilde';

  v_base  plataforma_negocios.negocios;
  v_nuevo uuid;
begin
  if v_slug in ('heladeria', 'catalogo', 'pedir', 'contacto', 'admin', 'programador') then
    raise exception 'El slug "%" está reservado: usá otro.', v_slug;
  end if;
  select * into strict v_base from plataforma_negocios.negocios where slug = 'heladeria';

  v_nuevo := plataforma_negocios.alta_negocio(v_slug, v_nombre, 'heladeria-gustos');

  -- El WhatsApp sigue siendo el tuyo: los pedidos de prueba te llegan a vos.
  -- El aviso es obligatorio en una muestra: usa el nombre de un negocio real que
  -- todavía no la aprobó, y un cliente no puede creer que es la página oficial.
  update plataforma_negocios.negocios set
    textos = (v_base.textos - 'presentacion') || jsonb_build_object(
      'aviso', 'Página de muestra · no es el sitio oficial · gustos y precios de ejemplo'),
    preguntas = v_base.preguntas, horarios = v_base.horarios,
    color_primario = v_base.color_primario, fondo_color = v_base.fondo_color,
    direccion = v_direccion, localidad = v_localidad,
    telefono = v_base.telefono, whatsapp = v_base.whatsapp,
    moneda = v_base.moneda, mostrar_precios = v_base.mostrar_precios
  where id = v_nuevo;

  insert into plataforma_negocios.items (negocio_id, nombre, descripcion, categoria, precio, unidad, clase, gramos, max_gustos, destacado, orden)
  select v_nuevo, nombre, descripcion, categoria, precio, unidad, clase, gramos, max_gustos, destacado, orden
  from plataforma_negocios.items
  where negocio_id = v_base.id and activo and borrado_en is null;
end;
$$;

-- CUANDO EL DUEÑO ACEPTA (primero creale el usuario en Authentication > Users):
--   select plataforma_negocios.agregar_admin('heladeria-don-carlos', 'dueno@mail.com');
--   update plataforma_negocios.negocios
--      set textos = textos - 'aviso', whatsapp = '54911XXXXXXXX', telefono = '11 XXXX-XXXX'
--    where slug = 'heladeria-don-carlos';
