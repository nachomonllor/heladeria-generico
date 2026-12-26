-- REGISTRO TÉCNICO: lo ve solo el programador. Va después de esquema.sql.
-- Copia de referencia: ya está aplicado en la base.
--
-- Sin datos personales: ni nombres, ni teléfonos, ni direcciones, ni IP. La zona
-- es la ciudad aproximada que deduce el servidor; la IP no se guarda.

create table plataforma_negocios.programadores (
  user_id   uuid primary key references auth.users(id),
  creado_en timestamptz not null default now()
);
alter table plataforma_negocios.programadores enable row level security;
revoke all on plataforma_negocios.programadores from public, anon, authenticated;
-- Alta (a mano, desde el SQL Editor):
--   insert into plataforma_negocios.programadores (user_id) values ('<id del usuario>');

create function plataforma_negocios.es_programador()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from plataforma_negocios.programadores p where p.user_id = (select auth.uid()));
$$;
revoke all on function plataforma_negocios.es_programador() from public, anon;
grant execute on function plataforma_negocios.es_programador() to authenticated;

create table plataforma_negocios.registro (
  id         bigint generated always as identity primary key,
  negocio_id uuid not null references plataforma_negocios.negocios(id),
  creado_en  timestamptz not null default now(),
  tipo       text not null check (tipo in ('empezo_pedido','pedido_fallido','error','entro_panel')),
  detalle    text not null default '' check (length(detalle) <= 300),
  pantalla   text not null default '' check (length(pantalla) <= 200),
  celular    boolean not null default false,
  ciudad     text,
  region     text,
  pais       text
);
create index registro_negocio_creado_idx on plataforma_negocios.registro (negocio_id, creado_en);
alter table plataforma_negocios.registro enable row level security;
revoke all on plataforma_negocios.registro from public, anon, authenticated;
grant insert (negocio_id, tipo, detalle, pantalla, celular) on plataforma_negocios.registro to anon, authenticated;
grant select on plataforma_negocios.registro to authenticated;

create policy registro_alta_publico on plataforma_negocios.registro
  for insert to anon
  with check (
    tipo <> 'entro_panel'
    and exists (select 1 from plataforma_negocios.negocios n
                where n.id = registro.negocio_id and n.activo and n.borrado_en is null)
  );
create policy registro_alta_con_sesion on plataforma_negocios.registro
  for insert to authenticated
  with check (
    (tipo <> 'entro_panel' or plataforma_negocios.es_admin(negocio_id))
    and exists (select 1 from plataforma_negocios.negocios n
                where n.id = registro.negocio_id and n.activo and n.borrado_en is null)
  );
create policy registro_lectura on plataforma_negocios.registro
  for select to authenticated using ((select plataforma_negocios.es_programador()));

-- Zona aproximada también en las visitas.
alter table plataforma_negocios.visitas
  add column ciudad text, add column region text, add column pais text;

-- La completa el servidor a partir de los encabezados. Si no vienen, queda vacía;
-- nunca impide guardar la fila.
create function plataforma_negocios.poner_zona()
returns trigger language plpgsql set search_path = ''
as $$
declare
  h jsonb;
begin
  new.ciudad := null; new.region := null; new.pais := null;
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
    new.ciudad := left(nullif(h->>'cf-ipcity', ''), 80);
    new.region := left(nullif(h->>'cf-region', ''), 80);
    new.pais   := left(nullif(h->>'cf-ipcountry', ''), 2);
  exception when others then
    null;
  end;
  return new;
end;
$$;
revoke all on function plataforma_negocios.poner_zona() from public, anon, authenticated;
create trigger visitas_zona  before insert on plataforma_negocios.visitas  for each row execute function plataforma_negocios.poner_zona();
create trigger registro_zona before insert on plataforma_negocios.registro for each row execute function plataforma_negocios.poner_zona();

-- TABLERO: cantidades por negocio y las últimas anotaciones. No devuelve ningún
-- dato de los clientes ni montos: solo contadores y fechas.
create function plataforma_negocios.tablero_programador(p_rubro text, p_dias integer default 30)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  desde timestamptz;
begin
  if not plataforma_negocios.es_programador() then
    raise exception 'Sin permiso.' using errcode = '42501';
  end if;
  if p_dias not in (7, 30, 90) then p_dias := 30; end if;
  desde := now() - make_interval(days => p_dias);

  return jsonb_build_object(
    'dias', p_dias,
    'negocios', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.visitas desc, x.nombre), '[]'::jsonb) from (
        select n.slug, n.nombre, n.es_ejemplo,
          (select count(*) from plataforma_negocios.visitas v where v.negocio_id = n.id and v.creado_en >= desde) as visitas,
          (select count(*) from plataforma_negocios.registro g where g.negocio_id = n.id and g.creado_en >= desde and g.tipo = 'empezo_pedido') as empezados,
          (select count(*) from plataforma_negocios.pedidos p where p.negocio_id = n.id and p.creado_en >= desde) as pedidos,
          (select count(*) from plataforma_negocios.registro g where g.negocio_id = n.id and g.creado_en >= desde and g.tipo in ('error','pedido_fallido')) as errores,
          (select max(p.creado_en) from plataforma_negocios.pedidos p where p.negocio_id = n.id) as ultimo_pedido,
          (select max(g.creado_en) from plataforma_negocios.registro g where g.negocio_id = n.id and g.tipo = 'entro_panel') as ultimo_ingreso,
          (select max(h.creado_en) from plataforma_negocios.historial h where h.negocio_id = n.id and h.autor is not null) as ultimo_cambio
        from plataforma_negocios.negocios n
        where n.rubro_id = p_rubro and n.activo and n.borrado_en is null
      ) x),
    'zonas', (
      select coalesce(jsonb_agg(jsonb_build_object('zona', z.zona, 'cantidad', z.c) order by z.c desc, z.zona), '[]'::jsonb) from (
        select coalesce(nullif(concat_ws(', ', v.ciudad, v.region), ''), v.pais, 'Sin dato') as zona, count(*) as c
        from plataforma_negocios.visitas v join plataforma_negocios.negocios n on n.id = v.negocio_id
        where n.rubro_id = p_rubro and v.creado_en >= desde
        group by 1 order by 2 desc limit 12) z),
    'registro', (
      select coalesce(jsonb_agg(to_jsonb(r) order by r.id desc), '[]'::jsonb) from (
        select g.id, g.creado_en, g.tipo, g.detalle, g.pantalla, g.celular, g.ciudad, n.nombre as negocio
        from plataforma_negocios.registro g join plataforma_negocios.negocios n on n.id = g.negocio_id
        where n.rubro_id = p_rubro and g.creado_en >= desde
        order by g.id desc limit 200) r)
  );
end;
$$;
revoke all on function plataforma_negocios.tablero_programador(text, integer) from public, anon;
grant execute on function plataforma_negocios.tablero_programador(text, integer) to authenticated;

-- ENTREGA: todo lo de UN negocio, para dárselo al dueño si corta el servicio.
-- Trae datos de clientes: solo para el programador, y cada descarga queda anotada.
alter table plataforma_negocios.registro drop constraint registro_tipo_check;
alter table plataforma_negocios.registro add constraint registro_tipo_check
  check (tipo in ('empezo_pedido','pedido_fallido','error','entro_panel','entrega'));

-- 'entrega' la anota solo la función: nadie la puede escribir a mano.
drop policy registro_alta_publico on plataforma_negocios.registro;
create policy registro_alta_publico on plataforma_negocios.registro
  for insert to anon
  with check (
    tipo not in ('entro_panel','entrega')
    and exists (select 1 from plataforma_negocios.negocios n
                where n.id = registro.negocio_id and n.activo and n.borrado_en is null)
  );
drop policy registro_alta_con_sesion on plataforma_negocios.registro;
create policy registro_alta_con_sesion on plataforma_negocios.registro
  for insert to authenticated
  with check (
    tipo <> 'entrega'
    and (tipo <> 'entro_panel' or plataforma_negocios.es_admin(negocio_id))
    and exists (select 1 from plataforma_negocios.negocios n
                where n.id = registro.negocio_id and n.activo and n.borrado_en is null)
  );

create function plataforma_negocios.exportar_negocio(p_slug text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  n plataforma_negocios.negocios;
begin
  if not plataforma_negocios.es_programador() then
    raise exception 'Sin permiso.' using errcode = '42501';
  end if;
  select * into n from plataforma_negocios.negocios where slug = p_slug;
  if not found then
    raise exception 'No existe ese negocio.' using errcode = 'P0002';
  end if;

  insert into plataforma_negocios.registro (negocio_id, tipo, detalle, pantalla)
  values (n.id, 'entrega', 'Se descargaron todos los datos', '/programador');

  return jsonb_build_object(
    'negocio', to_jsonb(n),
    'items', (select coalesce(jsonb_agg(to_jsonb(i) order by i.orden, i.creado_en), '[]'::jsonb)
              from plataforma_negocios.items i where i.negocio_id = n.id),
    'pedidos', (select coalesce(jsonb_agg(to_jsonb(p) order by p.creado_en desc), '[]'::jsonb)
                from plataforma_negocios.pedidos p where p.negocio_id = n.id),
    'historial', (select coalesce(jsonb_agg(to_jsonb(h) order by h.id desc), '[]'::jsonb)
                  from plataforma_negocios.historial h where h.negocio_id = n.id),
    'visitas', (select coalesce(jsonb_agg(jsonb_build_object('dia', v.dia, 'cantidad', v.c) order by v.dia desc), '[]'::jsonb)
                from (select (creado_en at time zone n.zona_horaria)::date as dia, count(*) as c
                      from plataforma_negocios.visitas where negocio_id = n.id group by 1) v)
  );
end;
$$;
revoke all on function plataforma_negocios.exportar_negocio(text) from public, anon;
grant execute on function plataforma_negocios.exportar_negocio(text) to authenticated;

-- ZONA APROXIMADA: ciudad, región, latitud y longitud según la conexión (nunca la IP).
-- Las manda la página; el país lo pone el servidor.
alter table plataforma_negocios.visitas
  add column lat numeric(5,2) check (lat between -90 and 90),
  add column lon numeric(6,2) check (lon between -180 and 180),
  add constraint visitas_zona_largo check (length(ciudad) <= 80 and length(region) <= 80);
alter table plataforma_negocios.registro
  add column lat numeric(5,2) check (lat between -90 and 90),
  add column lon numeric(6,2) check (lon between -180 and 180),
  add constraint registro_zona_largo check (length(ciudad) <= 80 and length(region) <= 80);
grant insert (ciudad, region, lat, lon) on plataforma_negocios.visitas  to anon, authenticated;
grant insert (ciudad, region, lat, lon) on plataforma_negocios.registro to anon, authenticated;

create or replace function plataforma_negocios.poner_zona()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.pais := null;
  begin
    new.pais := left(nullif(nullif(current_setting('request.headers', true), '')::jsonb->>'cf-ipcountry', ''), 2);
  exception when others then
    null;
  end;
  return new;
end;
$$;

-- Todo junto y en hora argentina, para mirarlo desde el SQL Editor:
--   select * from plataforma_negocios.actividad limit 100;
create view plataforma_negocios.actividad with (security_invoker = true) as
select a.creado_en at time zone 'America/Argentina/Buenos_Aires' as fecha, n.nombre as negocio,
       a.que, a.pantalla, a.detalle, a.origen,
       case when a.celular then 'celular' else 'computadora' end as equipo,
       a.ciudad, a.region, a.pais, a.lat, a.lon
from (
  select creado_en, negocio_id, 'visita' as que, ruta as pantalla, '' as detalle, origen, celular, ciudad, region, pais, lat, lon
  from plataforma_negocios.visitas
  union all
  select creado_en, negocio_id, tipo, pantalla, detalle, '', celular, ciudad, region, pais, lat, lon
  from plataforma_negocios.registro
) a
join plataforma_negocios.negocios n on n.id = a.negocio_id
order by a.creado_en desc;
revoke all on plataforma_negocios.actividad from public, anon, authenticated;

-- El tablero suma las últimas 100 visitas con su zona.
create or replace function plataforma_negocios.tablero_programador(p_rubro text, p_dias integer default 30)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  desde timestamptz;
begin
  if not plataforma_negocios.es_programador() then
    raise exception 'Sin permiso.' using errcode = '42501';
  end if;
  if p_dias not in (7, 30, 90) then p_dias := 30; end if;
  desde := now() - make_interval(days => p_dias);

  return jsonb_build_object(
    'dias', p_dias,
    'negocios', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.visitas desc, x.nombre), '[]'::jsonb) from (
        select n.slug, n.nombre, n.es_ejemplo,
          (select count(*) from plataforma_negocios.visitas v where v.negocio_id = n.id and v.creado_en >= desde) as visitas,
          (select count(*) from plataforma_negocios.registro g where g.negocio_id = n.id and g.creado_en >= desde and g.tipo = 'empezo_pedido') as empezados,
          (select count(*) from plataforma_negocios.pedidos p where p.negocio_id = n.id and p.creado_en >= desde) as pedidos,
          (select count(*) from plataforma_negocios.registro g where g.negocio_id = n.id and g.creado_en >= desde and g.tipo in ('error','pedido_fallido')) as errores,
          (select max(p.creado_en) from plataforma_negocios.pedidos p where p.negocio_id = n.id) as ultimo_pedido,
          (select max(g.creado_en) from plataforma_negocios.registro g where g.negocio_id = n.id and g.tipo = 'entro_panel') as ultimo_ingreso,
          (select max(h.creado_en) from plataforma_negocios.historial h where h.negocio_id = n.id and h.autor is not null) as ultimo_cambio
        from plataforma_negocios.negocios n
        where n.rubro_id = p_rubro and n.activo and n.borrado_en is null
      ) x),
    'zonas', (
      select coalesce(jsonb_agg(jsonb_build_object('zona', z.zona, 'cantidad', z.c) order by z.c desc, z.zona), '[]'::jsonb) from (
        select coalesce(nullif(concat_ws(', ', nullif(v.ciudad, ''), nullif(v.region, '')), ''), v.pais, 'Sin dato') as zona, count(*) as c
        from plataforma_negocios.visitas v join plataforma_negocios.negocios n on n.id = v.negocio_id
        where n.rubro_id = p_rubro and v.creado_en >= desde
        group by 1 order by 2 desc limit 12) z),
    'visitas', (
      select coalesce(jsonb_agg(to_jsonb(u) order by u.id desc), '[]'::jsonb) from (
        select v.id, v.creado_en, n.nombre as negocio, v.ruta, v.origen, v.celular, v.ciudad, v.region, v.pais, v.lat, v.lon
        from plataforma_negocios.visitas v join plataforma_negocios.negocios n on n.id = v.negocio_id
        where n.rubro_id = p_rubro and v.creado_en >= desde
        order by v.id desc limit 100) u),
    'registro', (
      select coalesce(jsonb_agg(to_jsonb(r) order by r.id desc), '[]'::jsonb) from (
        select g.id, g.creado_en, g.tipo, g.detalle, g.pantalla, g.celular, g.ciudad, n.nombre as negocio
        from plataforma_negocios.registro g join plataforma_negocios.negocios n on n.id = g.negocio_id
        where n.rubro_id = p_rubro and g.creado_en >= desde
        order by g.id desc limit 200) r)
  );
end;
$$;

-- ACTIVIDAD para la pantalla del programador: las columnas que se tilden y, si se
-- pide, agrupadas y contadas (como un "group by"). Las columnas salen de una lista
-- fija: cualquier otra cosa se ignora.
create function plataforma_negocios.actividad_programador(
  p_rubro text, p_dias integer, p_columnas text[], p_agrupar boolean default false, p_solo_visitas boolean default false
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  permitidas constant text[] := array['fecha','negocio','que','pantalla','detalle','origen','equipo','ciudad','region','pais','lat','lon'];
  cols text[];
  lista text;
  base text;
  filas jsonb;
  total bigint;
begin
  if not plataforma_negocios.es_programador() then
    raise exception 'Sin permiso.' using errcode = '42501';
  end if;
  if p_dias is null or p_dias not in (7, 30, 90) then p_dias := 30; end if;
  select array_agg(p order by o) into cols from unnest(permitidas) with ordinality as t(p, o) where p = any(p_columnas);
  if cols is null then
    return jsonb_build_object('total', 0, 'filas', '[]'::jsonb);
  end if;
  select string_agg(format('%I', c), ', ' order by o) into lista from unnest(cols) with ordinality as t(c, o);

  -- Al agrupar, la fecha cuenta por día: si no, cada fila sería un grupo.
  base := format($q$
    select a.creado_en, a.id, %s as fecha, n.nombre as negocio, a.que, a.pantalla, a.detalle, a.origen,
           case when a.celular then 'celular' else 'computadora' end as equipo, a.ciudad, a.region, a.pais, a.lat, a.lon
    from (
      select id, creado_en, negocio_id, 'visita' as que, ruta as pantalla, '' as detalle, origen, celular, ciudad, region, pais, lat, lon
      from plataforma_negocios.visitas
      union all
      select id, creado_en, negocio_id, tipo, pantalla, detalle, '', celular, ciudad, region, pais, lat, lon
      from plataforma_negocios.registro
    ) a join plataforma_negocios.negocios n on n.id = a.negocio_id
    where n.rubro_id = $1 and a.creado_en >= now() - make_interval(days => $2) and (not $3 or a.que = 'visita')
  $q$, case when p_agrupar then '(a.creado_en at time zone ''America/Argentina/Buenos_Aires'')::date' else 'a.creado_en' end);

  execute format('select count(*) from (%s) b', base) into total using p_rubro, p_dias, coalesce(p_solo_visitas, false);
  if p_agrupar then
    execute format(
      'select coalesce(jsonb_agg(to_jsonb(g) order by g.cantidad desc), ''[]''::jsonb) from (select %1$s, count(*) as cantidad from (%2$s) b group by %1$s order by cantidad desc limit 500) g',
      lista, base) into filas using p_rubro, p_dias, coalesce(p_solo_visitas, false);
  else
    execute format(
      'select coalesce(jsonb_agg(g.fila order by g.creado_en desc, g.id desc), ''[]''::jsonb) from (select b.creado_en, b.id, (select to_jsonb(s) from (select %1$s) s) as fila from (%2$s) b order by b.creado_en desc, b.id desc limit 500) g',
      (select string_agg(format('b.%I', c), ', ' order by o) from unnest(cols) with ordinality as t(c, o)), base)
      into filas using p_rubro, p_dias, coalesce(p_solo_visitas, false);
  end if;
  return jsonb_build_object('total', total, 'filas', filas);
end;
$$;
revoke all on function plataforma_negocios.actividad_programador(text, integer, text[], boolean, boolean) from public, anon;
grant execute on function plataforma_negocios.actividad_programador(text, integer, text[], boolean, boolean) to authenticated;
