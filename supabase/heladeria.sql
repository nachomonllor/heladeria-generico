-- =============================================================================
-- HELADERÍA: gustos y tamaños.
--
-- Va DESPUÉS de esquema.sql y registro.sql, en el mismo esquema que la pizzería.
-- Solo agrega cosas: las otras páginas que comparten la base siguen igual.
--
-- Los gustos y los tamaños son renglones de la misma tabla del menú (items), así
-- que ya tienen foto, papelera, versiones anteriores, respaldo y permisos.
--   clase = 'gusto'     sin precio. alcanza_gramos dice cuánto queda.
--   clase = 'tamano'    con precio, gramos y cuántos gustos entran.
--   clase = 'producto'  todo lo demás (postres, tortas), igual que en la pizzería.
--
-- alcanza_gramos:  null = hay de sobra
--                  0    = se terminó
--                  500  = queda poco: alcanza para tamaños de hasta 500 gramos
-- El día que haya balanzas debajo de los baldes, alcanza con que escriban acá.
-- =============================================================================
alter table plataforma_negocios.items
  add column clase text not null default 'producto' check (clase in ('producto', 'tamano', 'gusto')),
  add column gramos integer check (gramos between 1 and 20000),
  add column max_gustos integer check (max_gustos between 1 and 12),
  add column alcanza_gramos integer check (alcanza_gramos between 0 and 20000);

alter table plataforma_negocios.items add constraint items_tamano_completo
  check (clase <> 'tamano' or (gramos is not null and max_gustos is not null));

grant insert (clase, gramos, max_gustos, alcanza_gramos), update (gramos, max_gustos, alcanza_gramos)
  on plataforma_negocios.items to authenticated;

-- Volver a una versión anterior también recupera el peso y la cantidad de gustos.
-- Lo que queda de cada gusto NO se toca: es de hoy, no de cuando se guardó la versión.
do $cambio$
declare
  f text := pg_get_functiondef('plataforma_negocios.restaurar_version(bigint)'::regprocedure);
  viejo text := 'foto_url     = r.foto_url';
begin
  if (length(f) - length(replace(f, viejo, ''))) / length(viejo) <> 1 then raise exception 'restaurar_version cambió: revisar a mano'; end if;
  execute replace(f, viejo, viejo || ',
      gramos       = case when h.datos ? ''gramos'' then r.gramos else t.gramos end,
      max_gustos   = case when h.datos ? ''max_gustos'' then r.max_gustos else t.max_gustos end');
end;
$cambio$;

-- El resumen suma los gustos más pedidos.
do $cambio$
declare
  f text := pg_get_functiondef('plataforma_negocios.resumen(uuid,integer)'::regprocedure);
  viejo text := '''para_manana'', (select';
begin
  if (length(f) - length(replace(f, viejo, ''))) / length(viejo) <> 1 then raise exception 'resumen cambió: revisar a mano'; end if;
  execute replace(f, viejo, '''gustos_mas_pedidos'', (select coalesce(jsonb_agg(jsonb_build_object(''nombre'', gp.nombre, ''cantidad'', gp.c) order by gp.c desc, gp.nombre), ''[]''::jsonb)
        from (select g as nombre, sum(coalesce((i->>''cantidad'')::numeric, 1)) c
              from p, jsonb_array_elements(p.items) i,
                   jsonb_array_elements_text(case when jsonb_typeof(i->''gustos'') = ''array'' then i->''gustos'' else ''[]''::jsonb end) g
              where p.estado <> ''cancelado''
              group by 1 order by 2 desc, 1 limit 10) gp),
    ' || viejo);
end;
$cambio$;

-- Rubro propio, para no cambiar el "heladeria" que usa la plataforma multirrubro.
insert into plataforma_negocios.rubros (id, nombre, modulo_id, figura, orden, paleta, textos, secciones) values
('heladeria-gustos', 'Heladería', 'menu', 'helado', 41, '{"primario":"#d6477f","fondo":"#f4fbff"}', '{"eslogan":"Helado artesanal, hecho acá","menu_items":"Helados","titulo_items":"Armá tu helado","texto_items":"Elegí el tamaño y los gustos, en el orden que quieras.","item_singular":"producto","item_plural":"productos","presentacion":"Hacemos helado artesanal todos los días. Armá tu pote, elegí los gustos y pasá a buscarlo, o te lo llevamos.","texto_formulario":"Revisá tu pedido, dejanos tu nombre y te confirmamos por WhatsApp."}',
 array['presentacion','horarios','ubicacion','whatsapp','redes','preguntas']);

-- =============================================================================
-- IDIOMA del negocio: lo elige el dueño y vale para su panel y para su página.
-- Las traducciones están en el código (src/app/idiomas); acá solo va cuál.
-- =============================================================================
alter table plataforma_negocios.negocios
  add column idioma text not null default 'es' check (idioma in ('es', 'en', 'fr', 'pt'));
grant update (idioma) on plataforma_negocios.negocios to authenticated;
