-- COPIA DE REFERENCIA del esquema que ya está en Supabase (proyecto Clinica2025).
-- No hace falta correrla: la usan las pruebas para simular la base.

-- ============================================================================
-- PLATAFORMA DE NEGOCIOS · esquema plataforma_negocios
-- Proyecto Supabase: Clinica2025 (ref tuwlrspqlkpqatnaintx)
--
-- Un solo motor para muchos negocios y muchos rubros:
--   modulos  -> las 6 formas de trabajar (catálogo, menú, turnos, presupuesto,
--               portfolio, planes). Definen formulario, textos y estados.
--   rubros   -> cada rubro elige un módulo, sus textos y su paleta sugerida.
--               SUMAR UN RUBRO = INSERTAR UNA FILA.
--   negocios -> cada negocio (multi-negocio por slug) pertenece a un rubro.
--
-- Principios:
--   * NADA SE BORRA: no hay DELETE (revocado + trigger que lo impide).
--     Borrar = marcar borrado_en (papelera). Cada cambio guarda la versión
--     anterior completa en la tabla historial.
--   * Solo el dueño edita su negocio: todo pasa por es_admin(negocio_id).
--     "authenticated" solo NO alcanza (el proyecto comparte usuarios con
--     otras apps).
--
-- Este archivo ya fue aplicado con apply_migration (migraciones
-- plataforma_negocios_esquema y plataforma_negocios_rubros).
-- ============================================================================

create schema if not exists plataforma_negocios;

-- ----------------------------------------------------------------------------
-- 1. TABLAS
-- ----------------------------------------------------------------------------

-- Módulos: las formas de trabajar que entiende la app.
create table plataforma_negocios.modulos (
  id             text primary key check (id ~ '^[a-z_]+$'),
  nombre         text    not null,
  -- Qué tipo de solicitud genera el formulario público.
  tipo_solicitud text    not null check (tipo_solicitud in ('pedido','turno','presupuesto','consulta','inscripcion')),
  -- Cómo se arma el formulario y el listado (lo lee el frontend).
  config         jsonb   not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  -- Textos por defecto del módulo.
  textos         jsonb   not null default '{}'::jsonb check (jsonb_typeof(textos) = 'object'),
  -- Estados posibles de una solicitud: [{"id":"pendiente","nombre":"Pendiente"}, ...]
  estados        jsonb   not null default '[]'::jsonb check (jsonb_typeof(estados) = 'array'),
  orden          integer not null default 0
);

-- Rubros: sumar un rubro nuevo es insertar una fila acá.
create table plataforma_negocios.rubros (
  id        text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre    text    not null,
  modulo_id text    not null references plataforma_negocios.modulos (id),
  -- Secciones comunes que se muestran en el sitio.
  secciones text[]  not null default array['presentacion','horarios','ubicacion','whatsapp','redes','preguntas'],
  -- Textos que pisan a los del módulo (solo los que cambian).
  textos    jsonb   not null default '{}'::jsonb check (jsonb_typeof(textos) = 'object'),
  -- Paleta sugerida: {"primario":"#rrggbb","fondo":"#rrggbb"}
  paleta    jsonb   not null default '{}'::jsonb check (jsonb_typeof(paleta) = 'object'),
  -- Dibujo que se usa cuando un ítem no tiene foto.
  figura    text    not null default 'estrella',
  activo    boolean not null default true,
  orden     integer not null default 0
);

-- Negocios: uno por slug.
create table plataforma_negocios.negocios (
  id                uuid primary key default gen_random_uuid(),
  slug              text    not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  nombre            text    not null check (length(nombre) between 1 and 120),
  rubro_id          text    not null references plataforma_negocios.rubros (id),
  -- Textos propios del negocio (pisan a los del rubro y del módulo).
  textos            jsonb   not null default '{}'::jsonb check (jsonb_typeof(textos) = 'object'),
  -- Preguntas frecuentes: [{"pregunta":"...","respuesta":"..."}]
  preguntas         jsonb   not null default '[]'::jsonb check (jsonb_typeof(preguntas) = 'array'),
  -- Horarios: [{"dias":"Lunes a viernes","horas":"9 a 18 h"}]
  horarios          jsonb   not null default '[]'::jsonb check (jsonb_typeof(horarios) = 'array'),
  logo_url          text,
  -- Ícono de la pestaña. Vacío = se usa el logo o, si no hay, las iniciales.
  favicon_url       text,
  -- Foto grande del inicio. Vacía = se ve el dibujo del rubro.
  portada_url       text,
  usar_iniciales    boolean not null default true,
  color_primario    text    not null default '#b5536c' check (color_primario ~ '^#[0-9a-fA-F]{6}$'),
  fondo_tipo        text    not null default 'color' check (fondo_tipo in ('color','imagen')),
  fondo_color       text    not null default '#fffaf5' check (fondo_color ~ '^#[0-9a-fA-F]{6}$'),
  fondo_imagen_url  text,
  -- Color promedio de la imagen de fondo (lo calcula el navegador al subirla).
  fondo_imagen_tono text    check (fondo_imagen_tono is null or fondo_imagen_tono ~ '^#[0-9a-fA-F]{6}$'),
  fondo_ajuste      text    not null default 'rellenar' check (fondo_ajuste in ('rellenar','mosaico','centrar')),
  fondo_suavizado   integer not null default 40 check (fondo_suavizado between 0 and 100),
  direccion         text    not null default '' check (length(direccion) <= 200),
  localidad         text    not null default '' check (length(localidad) <= 120),
  maps_url          text    not null default '' check (length(maps_url) <= 500),
  telefono          text    not null default '' check (length(telefono) <= 40),
  whatsapp          text    not null default '' check (length(whatsapp) <= 40),
  instagram         text    not null default '' check (length(instagram) <= 120),
  facebook          text    not null default '' check (length(facebook) <= 200),
  moneda            text    not null default '$' check (length(moneda) between 1 and 6),
  mostrar_precios   boolean not null default true,
  zona_horaria      text    not null default 'America/Argentina/Buenos_Aires',
  -- Negocio de demostración: aparece en la portada de la plataforma.
  es_ejemplo        boolean not null default false,
  activo            boolean not null default true,
  borrado_en        timestamptz,
  creado_en         timestamptz not null default now(),
  actualizado_en    timestamptz not null default now()
);

-- Quién administra cada negocio. Para sacar a alguien se marca revocado_en.
create table plataforma_negocios.administradores (
  negocio_id  uuid not null references plataforma_negocios.negocios (id),
  user_id     uuid not null references auth.users (id),
  creado_en   timestamptz not null default now(),
  revocado_en timestamptz,
  primary key (negocio_id, user_id)
);
create index administradores_user_idx on plataforma_negocios.administradores (user_id);

-- Ítems: productos, platos, servicios, trabajos o planes, según el módulo.
create table plataforma_negocios.items (
  id             uuid primary key default gen_random_uuid(),
  negocio_id     uuid    not null references plataforma_negocios.negocios (id),
  nombre         text    not null check (length(nombre) between 1 and 120),
  descripcion    text    not null default '' check (length(descripcion) <= 2000),
  categoria      text    not null default '' check (length(categoria) <= 60),
  precio         numeric check (precio is null or precio >= 0),
  unidad         text    not null default '' check (length(unidad) <= 40),
  -- Duración en minutos (módulo de turnos).
  duracion_min   integer check (duracion_min is null or duracion_min between 1 and 1440),
  -- Dato extra corto: días y horarios (planes), técnica o medidas (portfolio).
  detalle        text    not null default '' check (length(detalle) <= 300),
  foto_url       text,
  activo         boolean not null default true,
  destacado      boolean not null default false,
  orden          integer not null default 0,
  borrado_en     timestamptz,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index items_negocio_idx on plataforma_negocios.items (negocio_id, orden);

-- Pedidos, turnos, presupuestos, consultas e inscripciones (columna tipo).
create table plataforma_negocios.pedidos (
  id             uuid primary key default gen_random_uuid(),
  negocio_id     uuid not null references plataforma_negocios.negocios (id),
  tipo           text not null default 'pedido' check (tipo in ('pedido','turno','presupuesto','consulta','inscripcion')),
  nombre         text not null check (length(nombre) between 1 and 120),
  telefono       text not null check (length(telefono) between 4 and 40),
  fecha          date,
  hora           text not null default '' check (length(hora) <= 40),
  modalidad      text not null default '' check (modalidad in ('','retiro','envio')),
  direccion      text not null default '' check (length(direccion) <= 200),
  -- [{"item_id":"...","nombre":"...","cantidad":2,"precio":1000,"unidad":"docena"}]
  items          jsonb not null default '[]'::jsonb
                 check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 60 and length(items::text) <= 20000),
  notas          text not null default '' check (length(notas) <= 1500),
  total_estimado numeric check (total_estimado is null or total_estimado >= 0),
  estado         text not null default 'pendiente'
                 check (estado in ('pendiente','confirmado','listo','entregado','atendido','respondido','terminado','inscripto','cancelado')),
  borrado_en     timestamptz,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index pedidos_negocio_creado_idx on plataforma_negocios.pedidos (negocio_id, creado_en desc);
create index pedidos_negocio_fecha_idx  on plataforma_negocios.pedidos (negocio_id, fecha);

-- Visitas: sin datos personales (ni IP, ni user agent, ni nada que identifique).
create table plataforma_negocios.visitas (
  id         bigint generated always as identity primary key,
  negocio_id uuid not null references plataforma_negocios.negocios (id),
  creado_en  timestamptz not null default now(),
  ruta       text not null check (length(ruta) <= 200),
  origen     text not null default 'Directo'
             check (origen in ('Google','Instagram','Facebook','WhatsApp','Bing','Otro sitio','Directo')),
  celular    boolean not null default false
);
create index visitas_negocio_creado_idx on plataforma_negocios.visitas (negocio_id, creado_en);

-- Historial: la fila anterior completa de cada cambio.
create table plataforma_negocios.historial (
  id         bigint generated always as identity primary key,
  negocio_id uuid  not null references plataforma_negocios.negocios (id),
  tabla      text  not null,
  fila_id    uuid  not null,
  accion     text  not null,            -- edicion | borrado | recuperado
  datos      jsonb not null,            -- la fila como estaba ANTES del cambio
  autor      uuid,
  creado_en  timestamptz not null default now()
);
create index historial_fila_idx on plataforma_negocios.historial (negocio_id, tabla, fila_id, creado_en desc);

-- ----------------------------------------------------------------------------
-- 2. FUNCIONES DE PERMISOS
-- ----------------------------------------------------------------------------

-- ¿El usuario logueado administra este negocio?
create or replace function plataforma_negocios.es_admin(p_negocio uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from plataforma_negocios.administradores a
    where a.user_id = (select auth.uid())
      and a.negocio_id = p_negocio
      and a.revocado_en is null
  );
$$;

-- ¿Puede subir un archivo a esa ruta del bucket? (la primera carpeta es el id del negocio)
create or replace function plataforma_negocios.puede_subir(p_ruta text)
returns boolean
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_carpeta text := split_part(p_ruta, '/', 1);
begin
  if v_carpeta !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return plataforma_negocios.es_admin(v_carpeta::uuid);
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. NADA SE BORRA: historial + prohibición de DELETE
-- ----------------------------------------------------------------------------

-- Antes de cada UPDATE guarda la fila anterior completa. No guarda versión si
-- lo único que cambió es el orden, el destacado o la fecha de actualización.
create or replace function plataforma_negocios.guardar_historial()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  ignorar  text[] := array['orden', 'destacado', 'actualizado_en'];
  viejo    jsonb  := to_jsonb(old);
  nuevo    jsonb  := to_jsonb(new);
  v_accion text   := 'edicion';
begin
  new.actualizado_en := now();
  if (viejo - ignorar) is distinct from (nuevo - ignorar) then
    if (viejo->>'borrado_en') is null and (nuevo->>'borrado_en') is not null then
      v_accion := 'borrado';
    elsif (viejo->>'borrado_en') is not null and (nuevo->>'borrado_en') is null then
      v_accion := 'recuperado';
    end if;
    insert into plataforma_negocios.historial (negocio_id, tabla, fila_id, accion, datos, autor)
    values (
      coalesce((viejo->>'negocio_id')::uuid, (viejo->>'id')::uuid),
      tg_table_name, (viejo->>'id')::uuid, v_accion, viejo, (select auth.uid())
    );
  end if;
  return new;
end;
$$;

create or replace function plataforma_negocios.prohibir_borrado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'En esta base no se borra nada: usá la papelera (borrado_en).';
end;
$$;

create trigger negocios_historial before update on plataforma_negocios.negocios
  for each row execute function plataforma_negocios.guardar_historial();
create trigger items_historial before update on plataforma_negocios.items
  for each row execute function plataforma_negocios.guardar_historial();
create trigger pedidos_historial before update on plataforma_negocios.pedidos
  for each row execute function plataforma_negocios.guardar_historial();

-- Trigger BEFORE DELETE (por fila) y BEFORE TRUNCATE en TODAS las tablas.
do $$
declare
  t text;
begin
  foreach t in array array['modulos','rubros','negocios','administradores','items','pedidos','visitas','historial'] loop
    execute format('create trigger %I before delete on plataforma_negocios.%I for each row execute function plataforma_negocios.prohibir_borrado()', t || '_sin_borrado', t);
    execute format('create trigger %I before truncate on plataforma_negocios.%I for each statement execute function plataforma_negocios.prohibir_borrado()', t || '_sin_vaciado', t);
  end loop;
end;
$$;

-- "Usar esta versión": vuelve a poner los datos de una versión anterior.
-- (El UPDATE dispara guardar_historial, así que la versión actual tampoco se pierde.)
create or replace function plataforma_negocios.restaurar_version(p_historial bigint)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  h plataforma_negocios.historial;
begin
  select * into h from plataforma_negocios.historial where id = p_historial;
  if not found or not plataforma_negocios.es_admin(h.negocio_id) then
    raise exception 'No se encontró esa versión o no tenés permiso.' using errcode = '42501';
  end if;

  if h.tabla = 'items' then
    update plataforma_negocios.items t set
      nombre       = coalesce(r.nombre, t.nombre),
      descripcion  = coalesce(r.descripcion, t.descripcion),
      categoria    = coalesce(r.categoria, t.categoria),
      precio       = r.precio,
      unidad       = coalesce(r.unidad, t.unidad),
      duracion_min = r.duracion_min,
      detalle      = coalesce(r.detalle, t.detalle),
      foto_url     = r.foto_url
    from jsonb_populate_record(null::plataforma_negocios.items, h.datos) r
    where t.id = h.fila_id;
  elsif h.tabla = 'negocios' then
    update plataforma_negocios.negocios t set
      nombre            = coalesce(r.nombre, t.nombre),
      textos            = coalesce(r.textos, t.textos),
      preguntas         = coalesce(r.preguntas, t.preguntas),
      horarios          = coalesce(r.horarios, t.horarios),
      logo_url          = r.logo_url,
      portada_url       = case when h.datos ? 'portada_url' then r.portada_url else t.portada_url end,
      favicon_url       = case when h.datos ? 'favicon_url' then r.favicon_url else t.favicon_url end,
      usar_iniciales    = coalesce(r.usar_iniciales, t.usar_iniciales),
      color_primario    = coalesce(r.color_primario, t.color_primario),
      fondo_tipo        = coalesce(r.fondo_tipo, t.fondo_tipo),
      fondo_color       = coalesce(r.fondo_color, t.fondo_color),
      fondo_imagen_url  = r.fondo_imagen_url,
      fondo_imagen_tono = r.fondo_imagen_tono,
      fondo_ajuste      = coalesce(r.fondo_ajuste, t.fondo_ajuste),
      fondo_suavizado   = coalesce(r.fondo_suavizado, t.fondo_suavizado),
      direccion         = coalesce(r.direccion, t.direccion),
      localidad         = coalesce(r.localidad, t.localidad),
      maps_url          = coalesce(r.maps_url, t.maps_url),
      telefono          = coalesce(r.telefono, t.telefono),
      whatsapp          = coalesce(r.whatsapp, t.whatsapp),
      instagram         = coalesce(r.instagram, t.instagram),
      facebook          = coalesce(r.facebook, t.facebook),
      moneda            = coalesce(r.moneda, t.moneda),
      mostrar_precios   = coalesce(r.mostrar_precios, t.mostrar_precios)
    from jsonb_populate_record(null::plataforma_negocios.negocios, h.datos) r
    where t.id = h.fila_id;
  elsif h.tabla = 'pedidos' then
    update plataforma_negocios.pedidos t set
      estado = coalesce(r.estado, t.estado),
      notas  = coalesce(r.notas, t.notas),
      fecha  = r.fecha,
      hora   = coalesce(r.hora, t.hora)
    from jsonb_populate_record(null::plataforma_negocios.pedidos, h.datos) r
    where t.id = h.fila_id;
  else
    raise exception 'Tabla no restaurable: %', h.tabla;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. RESUMEN (visitas + pedidos). Security definer que verifica es_admin.
-- ----------------------------------------------------------------------------
create or replace function plataforma_negocios.resumen(p_negocio uuid, p_dias integer default 7)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  zona  text;
  hoy   date;
  desde timestamptz;
  r     jsonb;
begin
  if not plataforma_negocios.es_admin(p_negocio) then
    raise exception 'Solo el dueño del negocio puede ver el resumen.' using errcode = '42501';
  end if;
  if p_dias not in (7, 15, 30) then
    p_dias := 7;
  end if;
  select n.zona_horaria into zona from plataforma_negocios.negocios n where n.id = p_negocio;
  hoy   := (now() at time zone zona)::date;
  desde := (hoy - (p_dias - 1))::timestamp at time zone zona;

  with dias as (
    select d::date as dia from generate_series(hoy - (p_dias - 1), hoy, interval '1 day') d
  ),
  v as (
    select * from plataforma_negocios.visitas
    where negocio_id = p_negocio and creado_en >= desde
  ),
  p as (
    select * from plataforma_negocios.pedidos
    where negocio_id = p_negocio and creado_en >= desde and borrado_en is null
  ),
  m as (  -- lo que está agendado para mañana y todavía no se cerró
    select * from plataforma_negocios.pedidos
    where negocio_id = p_negocio and borrado_en is null and fecha = hoy + 1
      and estado not in ('entregado', 'atendido', 'terminado', 'cancelado')
  )
  select jsonb_build_object(
    'dias', p_dias,
    'desde', hoy - (p_dias - 1),
    'hasta', hoy,
    'manana', hoy + 1,
    'visitas_total', (select count(*) from v),
    'visitas_celular', (select count(*) from v where celular),
    'visitas_por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia', dias.dia, 'cantidad',
        (select count(*) from v where (v.creado_en at time zone zona)::date = dias.dia)) order by dias.dia), '[]'::jsonb) from dias),
    'origenes', (select coalesce(jsonb_agg(jsonb_build_object('origen', o.origen, 'cantidad', o.c) order by o.c desc), '[]'::jsonb)
        from (select origen, count(*) c from v group by origen) o),
    'paginas', (select coalesce(jsonb_agg(jsonb_build_object('ruta', pg.ruta, 'cantidad', pg.c) order by pg.c desc), '[]'::jsonb)
        from (select ruta, count(*) c from v group by ruta order by c desc limit 10) pg),
    'pedidos_total', (select count(*) from p),
    'pedidos_pendientes', (select count(*) from plataforma_negocios.pedidos
        where negocio_id = p_negocio and borrado_en is null and estado = 'pendiente'),
    'monto_estimado', (select coalesce(sum(total_estimado), 0) from p where estado <> 'cancelado'),
    'pedidos_por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia', dias.dia, 'cantidad',
        (select count(*) from p where (p.creado_en at time zone zona)::date = dias.dia)) order by dias.dia), '[]'::jsonb) from dias),
    'mas_pedidos', (select coalesce(jsonb_agg(jsonb_build_object('nombre', pp.nombre, 'cantidad', pp.c) order by pp.c desc), '[]'::jsonb)
        from (select i->>'nombre' as nombre, sum(coalesce((i->>'cantidad')::numeric, 1)) c
              from p, jsonb_array_elements(p.items) i
              where p.estado <> 'cancelado'
              group by 1 order by 2 desc limit 10) pp),
    'para_manana', (select coalesce(jsonb_agg(jsonb_build_object('nombre', pm.nombre, 'unidad', pm.unidad,
        'cantidad', pm.c, 'pedidos', pm.n) order by pm.c desc), '[]'::jsonb)
        from (select i->>'nombre' as nombre, coalesce(i->>'unidad', '') as unidad,
                     sum(coalesce((i->>'cantidad')::numeric, 1)) c, count(distinct m.id) n
              from m, jsonb_array_elements(m.items) i
              group by 1, 2) pm),
    'agenda_manana', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre,
        'telefono', m.telefono, 'hora', m.hora, 'estado', m.estado, 'notas', m.notas,
        'detalle', (select coalesce(string_agg(i->>'nombre', ', '), '') from jsonb_array_elements(m.items) i))
        order by m.hora, m.creado_en), '[]'::jsonb) from m)
  ) into r;

  return r || jsonb_build_object(
    'tasa', case when (r->>'visitas_total')::int = 0 then 0
                 else round(((r->>'pedidos_total')::numeric / (r->>'visitas_total')::numeric) * 100, 1) end
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. FUNCIONES PARA EL SQL EDITOR (no se pueden llamar desde la app)
-- ----------------------------------------------------------------------------

-- Alta de un negocio de cualquier rubro. Ejemplo:
--   select plataforma_negocios.alta_negocio('panaderia-lopez', 'Panadería López', 'panaderia', 'dueno@mail.com');
create or replace function plataforma_negocios.alta_negocio(
  p_slug text, p_nombre text, p_rubro text, p_email_dueno text default null
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_id    uuid;
  v_user  uuid;
  v_rubro plataforma_negocios.rubros;
begin
  select * into v_rubro from plataforma_negocios.rubros where id = p_rubro;
  if not found then
    raise exception 'No existe el rubro "%". Rubros disponibles: %', p_rubro,
      (select string_agg(id, ', ' order by id) from plataforma_negocios.rubros);
  end if;
  if p_email_dueno is not null then
    select u.id into v_user from auth.users u where lower(u.email) = lower(trim(p_email_dueno));
    if v_user is null then
      raise exception 'No hay ningún usuario con el email %: crealo primero en Authentication > Users (con Auto Confirm).', p_email_dueno;
    end if;
  end if;

  insert into plataforma_negocios.negocios (slug, nombre, rubro_id, color_primario, fondo_color)
  values (p_slug, p_nombre, p_rubro,
          coalesce(v_rubro.paleta->>'primario', '#b5536c'),
          coalesce(v_rubro.paleta->>'fondo', '#fffaf5'))
  returning id into v_id;

  if v_user is not null then
    insert into plataforma_negocios.administradores (negocio_id, user_id) values (v_id, v_user);
  end if;
  return v_id;
end;
$$;

-- Suma un administrador a un negocio que ya existe (o le devuelve el acceso).
--   select plataforma_negocios.agregar_admin('panaderia-lopez', 'otro@mail.com');
create or replace function plataforma_negocios.agregar_admin(p_slug text, p_email text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_neg  uuid;
  v_user uuid;
begin
  select n.id into v_neg from plataforma_negocios.negocios n where n.slug = p_slug;
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_neg is null or v_user is null then
    raise exception 'No existe el negocio "%" o el usuario "%".', p_slug, p_email;
  end if;
  insert into plataforma_negocios.administradores (negocio_id, user_id)
  values (v_neg, v_user)
  on conflict (negocio_id, user_id) do update set revocado_en = null;
end;
$$;

-- Le saca el acceso a un administrador (no borra la fila: marca revocado_en).
--   select plataforma_negocios.quitar_admin('panaderia-lopez', 'otro@mail.com');
create or replace function plataforma_negocios.quitar_admin(p_slug text, p_email text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  update plataforma_negocios.administradores a set revocado_en = now()
  from plataforma_negocios.negocios n, auth.users u
  where n.slug = p_slug and lower(u.email) = lower(trim(p_email))
    and a.negocio_id = n.id and a.user_id = u.id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. RLS
-- ----------------------------------------------------------------------------
alter table plataforma_negocios.modulos         enable row level security;
alter table plataforma_negocios.rubros          enable row level security;
alter table plataforma_negocios.negocios        enable row level security;
alter table plataforma_negocios.administradores enable row level security;
alter table plataforma_negocios.items           enable row level security;
alter table plataforma_negocios.pedidos         enable row level security;
alter table plataforma_negocios.visitas         enable row level security;
alter table plataforma_negocios.historial       enable row level security;

-- Módulos y rubros: lectura pública, nadie los edita desde la app.
create policy modulos_lectura on plataforma_negocios.modulos
  for select to anon, authenticated using (true);
create policy rubros_lectura on plataforma_negocios.rubros
  for select to anon, authenticated using (true);

-- Negocios: el público ve los activos; el dueño ve y edita el suyo.
create policy negocios_lectura_publica on plataforma_negocios.negocios
  for select to anon, authenticated using (activo and borrado_en is null);
create policy negocios_lectura_admin on plataforma_negocios.negocios
  for select to authenticated using (plataforma_negocios.es_admin(id));
create policy negocios_edicion on plataforma_negocios.negocios
  for update to authenticated
  using (plataforma_negocios.es_admin(id)) with check (plataforma_negocios.es_admin(id));

-- Administradores: cada uno ve solo sus propias filas.
create policy administradores_propias on plataforma_negocios.administradores
  for select to authenticated using (user_id = (select auth.uid()) and revocado_en is null);

-- Ítems: el público ve los activos y no borrados; el dueño ve todo lo suyo.
create policy items_lectura_publica on plataforma_negocios.items
  for select to anon, authenticated using (activo and borrado_en is null);
create policy items_lectura_admin on plataforma_negocios.items
  for select to authenticated using (plataforma_negocios.es_admin(negocio_id));
create policy items_alta on plataforma_negocios.items
  for insert to authenticated with check (plataforma_negocios.es_admin(negocio_id));
create policy items_edicion on plataforma_negocios.items
  for update to authenticated
  using (plataforma_negocios.es_admin(negocio_id)) with check (plataforma_negocios.es_admin(negocio_id));

-- Pedidos: cualquiera puede cargar uno (pendiente, del tipo que corresponde al
-- módulo del negocio); solo el dueño los lee y los cambia de estado.
create policy pedidos_alta_publica on plataforma_negocios.pedidos
  for insert to anon, authenticated
  with check (
    estado = 'pendiente' and borrado_en is null
    and exists (
      select 1
      from plataforma_negocios.negocios n
      join plataforma_negocios.rubros  r on r.id = n.rubro_id
      join plataforma_negocios.modulos m on m.id = r.modulo_id
      where n.id = pedidos.negocio_id and n.activo and n.borrado_en is null
        and m.tipo_solicitud = pedidos.tipo
    )
  );
create policy pedidos_lectura on plataforma_negocios.pedidos
  for select to authenticated using (plataforma_negocios.es_admin(negocio_id));
create policy pedidos_edicion on plataforma_negocios.pedidos
  for update to authenticated
  using (plataforma_negocios.es_admin(negocio_id)) with check (plataforma_negocios.es_admin(negocio_id));

-- Visitas: solo insert (nunca se leen directo; el resumen sale de la función).
create policy visitas_alta on plataforma_negocios.visitas
  for insert to anon, authenticated
  with check (
    ruta not like '%/admin%'
    and exists (
      select 1 from plataforma_negocios.negocios n
      where n.id = visitas.negocio_id and n.activo and n.borrado_en is null
    )
  );

-- Historial: solo lo lee el dueño. Lo escribe únicamente el trigger.
create policy historial_lectura on plataforma_negocios.historial
  for select to authenticated using (plataforma_negocios.es_admin(negocio_id));

-- ----------------------------------------------------------------------------
-- 7. PERMISOS (grants). Sin DELETE para nadie; columnas editables acotadas.
-- ----------------------------------------------------------------------------
grant usage on schema plataforma_negocios to anon, authenticated;

revoke all on all tables in schema plataforma_negocios from public, anon, authenticated;

grant select on plataforma_negocios.modulos, plataforma_negocios.rubros,
                plataforma_negocios.negocios, plataforma_negocios.items
  to anon, authenticated;

grant insert (negocio_id, tipo, nombre, telefono, fecha, hora, modalidad, direccion, items, notas, total_estimado)
  on plataforma_negocios.pedidos to anon, authenticated;
grant insert (negocio_id, ruta, origen, celular)
  on plataforma_negocios.visitas to anon, authenticated;

grant select on plataforma_negocios.pedidos, plataforma_negocios.historial,
                plataforma_negocios.administradores
  to authenticated;

grant insert (id, negocio_id, nombre, descripcion, categoria, precio, unidad, duracion_min, detalle,
              foto_url, activo, destacado, orden, borrado_en)
  on plataforma_negocios.items to authenticated;
grant update (nombre, descripcion, categoria, precio, unidad, duracion_min, detalle,
              foto_url, activo, destacado, orden, borrado_en)
  on plataforma_negocios.items to authenticated;

-- El dueño NO puede cambiar slug, rubro, activo ni es_ejemplo de su negocio.
grant update (nombre, textos, preguntas, horarios, logo_url, favicon_url, portada_url, usar_iniciales, color_primario,
              fondo_tipo, fondo_color, fondo_imagen_url, fondo_imagen_tono, fondo_ajuste, fondo_suavizado,
              direccion, localidad, maps_url, telefono, whatsapp, instagram, facebook, moneda, mostrar_precios)
  on plataforma_negocios.negocios to authenticated;

grant update (estado, notas, fecha, hora, borrado_en)
  on plataforma_negocios.pedidos to authenticated;

-- Funciones: nada para public/anon; lo justo para authenticated.
revoke all on all functions in schema plataforma_negocios from public, anon, authenticated;
grant execute on function plataforma_negocios.es_admin(uuid)            to authenticated;
grant execute on function plataforma_negocios.puede_subir(text)         to authenticated;
grant execute on function plataforma_negocios.resumen(uuid, integer)    to authenticated;
grant execute on function plataforma_negocios.restaurar_version(bigint) to authenticated;

-- ----------------------------------------------------------------------------
-- 8. STORAGE: bucket público de solo-alta, una carpeta por negocio
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plataforma-negocios', 'plataforma-negocios', true, 5242880,
        array['image/webp','image/jpeg','image/png','image/gif','image/avif'])
on conflict (id) do nothing;

-- Lectura: el bucket es público (las fotos se ven por URL pública).
-- Alta: solo el dueño, y solo dentro de la carpeta de su negocio.
-- SIN políticas de update ni delete: una foto subida no se pisa ni se borra.
create policy "plataforma_negocios subir solo el dueño" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'plataforma-negocios' and plataforma_negocios.puede_subir(name));

-- ============================================================================
-- 9. MÓDULOS Y RUBROS
-- ============================================================================
insert into plataforma_negocios.modulos (id, nombre, tipo_solicitud, orden, config, estados, textos) values
('catalogo', 'Catálogo con pedidos', 'pedido', 10,
 '{"elegir_items":"varios","pide_fecha":true,"fecha_por_defecto":"ninguna","pide_hora":false,"pide_entrega":true,"pide_direccion":false,"notas_obligatorias":false,"usa_duracion":false,"vista":"tarjetas","etiqueta_detalle":"","manana":"preparar"}',
 '[{"id":"pendiente","nombre":"Pendiente"},{"id":"confirmado","nombre":"Confirmado"},{"id":"listo","nombre":"Listo"},{"id":"entregado","nombre":"Entregado"},{"id":"cancelado","nombre":"Cancelado"}]',
 '{"item_singular":"producto","item_plural":"productos","menu_items":"Productos","titulo_items":"Nuestros productos","texto_items":"Mirá todo lo que tenemos. Elegí lo que te guste y armá tu pedido.","solicitud_singular":"pedido","solicitud_plural":"pedidos","menu_formulario":"Hacer pedido","titulo_formulario":"Hacé tu pedido","texto_formulario":"Elegí los productos, completá tus datos y te confirmamos por WhatsApp.","boton_formulario":"Enviar pedido","etiqueta_fecha":"¿Para qué día lo necesitás?","etiqueta_hora":"Horario preferido","etiqueta_notas":"Aclaraciones","saludo_whatsapp":"¡Hola! Quiero hacer este pedido:","titulo_manana":"Qué hay que preparar para mañana","eslogan":"Hecho con dedicación, todos los días","presentacion":"Somos un negocio de barrio que trabaja con productos frescos y atención personalizada. Escribinos y armamos tu pedido."}'),
('menu', 'Menú con categorías y pedidos', 'pedido', 20,
 '{"elegir_items":"varios","pide_fecha":true,"fecha_por_defecto":"hoy","pide_hora":true,"pide_entrega":true,"pide_direccion":false,"notas_obligatorias":false,"usa_duracion":false,"vista":"lista","etiqueta_detalle":"","manana":"preparar"}',
 '[{"id":"pendiente","nombre":"Pendiente"},{"id":"confirmado","nombre":"En preparación"},{"id":"listo","nombre":"Listo"},{"id":"entregado","nombre":"Entregado"},{"id":"cancelado","nombre":"Cancelado"}]',
 '{"item_singular":"plato","item_plural":"platos","menu_items":"Menú","titulo_items":"Nuestro menú","texto_items":"Elegí lo que quieras comer y pedilo para retirar o para que te lo llevemos.","solicitud_singular":"pedido","solicitud_plural":"pedidos","menu_formulario":"Hacer pedido","titulo_formulario":"Hacé tu pedido","texto_formulario":"Armá tu pedido, completá tus datos y te confirmamos por WhatsApp.","boton_formulario":"Enviar pedido","etiqueta_fecha":"¿Para qué día?","etiqueta_hora":"¿Para qué hora?","etiqueta_notas":"Aclaraciones","saludo_whatsapp":"¡Hola! Quiero hacer este pedido:","titulo_manana":"Qué hay que preparar para mañana","eslogan":"Cocina casera, como en casa","presentacion":"Cocinamos todos los días con ingredientes frescos. Vení a conocernos o pedí para llevar."}'),
('turnos', 'Servicios con turnos', 'turno', 30,
 '{"elegir_items":"uno","pide_fecha":true,"pide_hora":true,"pide_entrega":false,"pide_direccion":false,"notas_obligatorias":false,"usa_duracion":true,"vista":"lista","etiqueta_detalle":"","manana":"agenda"}',
 '[{"id":"pendiente","nombre":"Pendiente"},{"id":"confirmado","nombre":"Confirmado"},{"id":"atendido","nombre":"Atendido"},{"id":"cancelado","nombre":"Cancelado"}]',
 '{"item_singular":"servicio","item_plural":"servicios","menu_items":"Servicios","titulo_items":"Nuestros servicios","texto_items":"Elegí el servicio que necesitás y pedí tu turno.","solicitud_singular":"turno","solicitud_plural":"turnos","menu_formulario":"Pedir turno","titulo_formulario":"Pedí tu turno","texto_formulario":"Elegí el servicio, el día y el horario que preferís. Te confirmamos por WhatsApp.","boton_formulario":"Pedir turno","etiqueta_fecha":"¿Qué día preferís?","etiqueta_hora":"¿En qué horario?","etiqueta_notas":"Aclaraciones","saludo_whatsapp":"¡Hola! Quiero pedir un turno:","titulo_manana":"Turnos de mañana","eslogan":"Atención profesional, con turno","presentacion":"Atendemos con turno para que no tengas que esperar. Pedí el tuyo en un minuto."}'),
('presupuesto', 'Pedido de presupuesto', 'presupuesto', 40,
 '{"elegir_items":"opcional","pide_fecha":false,"pide_hora":false,"pide_entrega":false,"pide_direccion":true,"notas_obligatorias":true,"usa_duracion":false,"vista":"tarjetas","etiqueta_detalle":"","manana":"ninguno"}',
 '[{"id":"pendiente","nombre":"Pendiente"},{"id":"respondido","nombre":"Presupuesto enviado"},{"id":"terminado","nombre":"Trabajo hecho"},{"id":"cancelado","nombre":"Cancelado"}]',
 '{"item_singular":"trabajo","item_plural":"trabajos","menu_items":"Trabajos","titulo_items":"Trabajos que hacemos","texto_items":"Estos son los trabajos más pedidos. Si necesitás otra cosa, consultanos igual.","solicitud_singular":"pedido de presupuesto","solicitud_plural":"pedidos de presupuesto","menu_formulario":"Pedir presupuesto","titulo_formulario":"Pedí tu presupuesto","texto_formulario":"Contanos qué necesitás y te pasamos un presupuesto sin compromiso.","boton_formulario":"Pedir presupuesto","etiqueta_fecha":"¿Para cuándo lo necesitás?","etiqueta_hora":"Horario preferido","etiqueta_notas":"Contanos qué necesitás","etiqueta_direccion":"¿En qué zona o dirección es el trabajo?","saludo_whatsapp":"¡Hola! Quiero pedir un presupuesto:","titulo_manana":"Para mañana","eslogan":"Trabajos prolijos y garantizados","presentacion":"Hacemos trabajos a domicilio con materiales de primera y presupuesto sin cargo."}'),
('portfolio', 'Portfolio o galería', 'consulta', 50,
 '{"elegir_items":"opcional","pide_fecha":false,"pide_hora":false,"pide_entrega":false,"pide_direccion":false,"notas_obligatorias":true,"usa_duracion":false,"vista":"galeria","etiqueta_detalle":"Técnica, medidas o material","manana":"ninguno"}',
 '[{"id":"pendiente","nombre":"Pendiente"},{"id":"respondido","nombre":"Respondida"},{"id":"terminado","nombre":"Cerrada"},{"id":"cancelado","nombre":"Cancelada"}]',
 '{"item_singular":"trabajo","item_plural":"trabajos","menu_items":"Trabajos","titulo_items":"Mis trabajos","texto_items":"Una selección de trabajos. Si alguno te interesa, escribime.","solicitud_singular":"consulta","solicitud_plural":"consultas","menu_formulario":"Consultar","titulo_formulario":"Hacé tu consulta","texto_formulario":"Contame qué tenés en mente y te respondo por WhatsApp.","boton_formulario":"Enviar consulta","etiqueta_fecha":"¿Para cuándo?","etiqueta_hora":"Horario preferido","etiqueta_notas":"Contame tu idea","saludo_whatsapp":"¡Hola! Quiero hacer una consulta:","titulo_manana":"Para mañana","eslogan":"Trabajos hechos a mano, uno por uno","presentacion":"Cada trabajo es único. Mirá la galería y escribime si querés encargar algo parecido o a medida."}'),
('planes', 'Planes y horarios', 'inscripcion', 60,
 '{"elegir_items":"uno","pide_fecha":false,"pide_hora":false,"pide_entrega":false,"pide_direccion":false,"notas_obligatorias":false,"usa_duracion":false,"vista":"planes","etiqueta_detalle":"Días y horarios","manana":"ninguno"}',
 '[{"id":"pendiente","nombre":"Pendiente"},{"id":"respondido","nombre":"Contactado"},{"id":"inscripto","nombre":"Inscripto"},{"id":"cancelado","nombre":"Cancelado"}]',
 '{"item_singular":"plan","item_plural":"planes","menu_items":"Planes","titulo_items":"Planes y horarios","texto_items":"Elegí el plan que mejor te queda y anotate.","solicitud_singular":"inscripción","solicitud_plural":"inscripciones","menu_formulario":"Anotarme","titulo_formulario":"Anotate","texto_formulario":"Elegí el plan, dejanos tus datos y te contactamos por WhatsApp.","boton_formulario":"Quiero anotarme","etiqueta_fecha":"¿Cuándo querés empezar?","etiqueta_hora":"Horario preferido","etiqueta_notas":"Aclaraciones","saludo_whatsapp":"¡Hola! Quiero anotarme:","titulo_manana":"Para mañana","eslogan":"Empezá hoy, a tu ritmo","presentacion":"Tenemos planes para todos los niveles y horarios. Vení a probar una clase."}');

insert into plataforma_negocios.rubros (id, nombre, modulo_id, figura, orden, paleta, textos) values
-- Catálogo con pedidos
('pasteleria',       'Pastelería',         'catalogo',    'torta',       10,  '{"primario":"#b5536c","fondo":"#fff8f3"}', '{"eslogan":"Tortas y cosas ricas por encargo"}'),
('panaderia',        'Panadería',          'catalogo',    'pan',         20,  '{"primario":"#a9682b","fondo":"#fffaf0"}', '{"eslogan":"Pan del día, todos los días"}'),
('tarteria',         'Tartería',           'catalogo',    'torta',       30,  '{"primario":"#c0603c","fondo":"#fff9f2"}', '{"eslogan":"Tartas caseras por encargo"}'),
('heladeria',        'Heladería',          'catalogo',    'helado',      40,  '{"primario":"#d6477f","fondo":"#f4fbff"}', '{"titulo_items":"Sabores y productos","eslogan":"Helado artesanal de verdad"}'),
('viandas',          'Viandas',            'catalogo',    'plato',       50,  '{"primario":"#3f8f4f","fondo":"#f7fbf4"}', '{"item_singular":"vianda","item_plural":"viandas","menu_items":"Viandas","titulo_items":"Nuestras viandas","eslogan":"Comida casera lista para tu semana"}'),
('rotiseria',        'Rotisería',          'catalogo',    'plato',       60,  '{"primario":"#c2452d","fondo":"#fff8f1"}', '{"eslogan":"Comida casera para llevar"}'),
('verduleria',       'Verdulería',         'catalogo',    'hoja',        70,  '{"primario":"#2f8f46","fondo":"#f6fbf2"}', '{"eslogan":"Frutas y verduras frescas"}'),
('dietetica',        'Dietética',          'catalogo',    'hoja',        80,  '{"primario":"#6b8e23","fondo":"#fbfaf0"}', '{"eslogan":"Productos naturales y sueltos"}'),
('vivero',           'Vivero',             'catalogo',    'hoja',        90,  '{"primario":"#2e7d5b","fondo":"#f3faf5"}', '{"item_singular":"planta","item_plural":"plantas","titulo_items":"Plantas y productos","eslogan":"Plantas para tu casa y tu jardín"}'),
('regaleria',        'Regalería',          'catalogo',    'regalo',      100, '{"primario":"#8e5bb5","fondo":"#fbf7ff"}', '{"eslogan":"El regalo justo para cada ocasión"}'),
-- Menú con categorías y pedidos
('restaurante',      'Restaurante',        'menu',        'plato',       110, '{"primario":"#9c3b2e","fondo":"#fffaf5"}', '{}'),
('pizzeria',         'Pizzería',           'menu',        'plato',       120, '{"primario":"#c8372d","fondo":"#fff9f0"}', '{"eslogan":"Pizza a la piedra y empanadas"}'),
('hamburgueseria',   'Hamburguesería',     'menu',        'plato',       130, '{"primario":"#d9822b","fondo":"#1b1a19"}', '{"eslogan":"Hamburguesas caseras a la parrilla"}'),
('cafeteria',        'Cafetería',          'menu',        'taza',        140, '{"primario":"#6f4e37","fondo":"#fbf6f0"}', '{"item_singular":"producto","item_plural":"productos","titulo_items":"Nuestra carta","eslogan":"Café de especialidad y algo rico"}'),
-- Servicios con turnos
('peluqueria',       'Peluquería',         'turnos',      'tijera',      150, '{"primario":"#7a4fa3","fondo":"#faf7fd"}', '{}'),
('barberia',         'Barbería',           'turnos',      'tijera',      160, '{"primario":"#c9a227","fondo":"#17191d"}', '{"eslogan":"Cortes y barba con turno"}'),
('estetica',         'Estética',           'turnos',      'estrella',    170, '{"primario":"#c0567f","fondo":"#fff7fa"}', '{"item_singular":"tratamiento","item_plural":"tratamientos","menu_items":"Tratamientos","titulo_items":"Nuestros tratamientos"}'),
('manicura',         'Manicura',           'turnos',      'estrella',    180, '{"primario":"#d0527a","fondo":"#fff6f9"}', '{}'),
('consultorio',      'Consultorio',        'turnos',      'cruz',        190, '{"primario":"#2a7fa8","fondo":"#f4fafd"}', '{"item_singular":"consulta","item_plural":"consultas","menu_items":"Atención","titulo_items":"Atención y prácticas","eslogan":"Atención profesional con turno"}'),
('veterinaria',      'Veterinaria',        'turnos',      'huella',      200, '{"primario":"#2f8f83","fondo":"#f3fbf9"}', '{"eslogan":"Cuidamos a tu mascota"}'),
('kinesiologia',     'Kinesiología',       'turnos',      'cruz',        210, '{"primario":"#2e86ab","fondo":"#f3f9fc"}', '{"item_singular":"sesión","item_plural":"sesiones","menu_items":"Sesiones","titulo_items":"Sesiones y tratamientos"}'),
('taller',           'Taller',             'turnos',      'herramienta', 220, '{"primario":"#51606e","fondo":"#f5f7f8"}', '{"eslogan":"Reparaciones con turno, sin esperas"}'),
-- Pedido de presupuesto
('plomero',          'Plomero',            'presupuesto', 'gota',        230, '{"primario":"#1f77b4","fondo":"#f3f8fc"}', '{}'),
('gasista',          'Gasista',            'presupuesto', 'llama',       240, '{"primario":"#d9622b","fondo":"#fff8f3"}', '{"eslogan":"Gasista matriculado"}'),
('electricista',     'Electricista',       'presupuesto', 'rayo',        250, '{"primario":"#b8860b","fondo":"#fffbee"}', '{}'),
('pintor-de-obra',   'Pintor de obra',     'presupuesto', 'pincel',      260, '{"primario":"#3b82b0","fondo":"#f5fafd"}', '{}'),
('cerrajero',        'Cerrajero',          'presupuesto', 'llave',       270, '{"primario":"#4a5568","fondo":"#f6f7f9"}', '{"eslogan":"Cerrajería a domicilio"}'),
('taller-mecanico',  'Taller mecánico',    'presupuesto', 'herramienta', 280, '{"primario":"#b03a2e","fondo":"#faf6f5"}', '{"etiqueta_direccion":"¿Qué vehículo es? (marca, modelo y año)"}'),
('fletes',           'Fletes',             'presupuesto', 'camion',      290, '{"primario":"#2c6e9e","fondo":"#f4f8fb"}', '{"item_singular":"servicio","item_plural":"servicios","menu_items":"Servicios","titulo_items":"Servicios que hacemos","etiqueta_direccion":"¿Desde dónde y hasta dónde?","eslogan":"Fletes y mudanzas"}'),
-- Portfolio o galería
('artista-plastico', 'Artista plástico',   'portfolio',   'pincel',      300, '{"primario":"#7c4d8f","fondo":"#faf8f5"}', '{"item_singular":"obra","item_plural":"obras","menu_items":"Obras","titulo_items":"Obras"}'),
('fotografo',        'Fotógrafo',          'portfolio',   'camara',      310, '{"primario":"#d0a65a","fondo":"#15161a"}', '{"titulo_items":"Mis trabajos"}'),
('tatuador',         'Tatuador',           'portfolio',   'pincel',      320, '{"primario":"#c0392b","fondo":"#141416"}', '{"item_singular":"diseño","item_plural":"diseños","menu_items":"Diseños","titulo_items":"Diseños y trabajos"}'),
('carpintero',       'Carpintero',         'portfolio',   'herramienta', 330, '{"primario":"#8a5a2b","fondo":"#fbf7f1"}', '{"eslogan":"Muebles a medida"}'),
('herreria',         'Herrería',           'portfolio',   'herramienta', 340, '{"primario":"#3d4852","fondo":"#f4f5f6"}', '{"eslogan":"Rejas, portones y estructuras a medida"}'),
-- Planes y horarios
('gimnasio',         'Gimnasio',           'planes',      'pesa',        350, '{"primario":"#f2b705","fondo":"#14171c"}', '{"eslogan":"Entrená a tu ritmo"}'),
('academia',         'Academia',           'planes',      'libro',       360, '{"primario":"#2b6cb0","fondo":"#f5f9fd"}', '{"item_singular":"curso","item_plural":"cursos","menu_items":"Cursos","titulo_items":"Cursos y horarios"}'),
('profesor-particular','Profesor particular','planes',    'libro',       370, '{"primario":"#3a7d5c","fondo":"#f6fbf8"}', '{"item_singular":"clase","item_plural":"clases","menu_items":"Clases","titulo_items":"Clases y horarios","titulo_formulario":"Pedí tu clase","boton_formulario":"Quiero una clase"}'),
('escuela-de-danza', 'Escuela de danza',   'planes',      'estrella',    380, '{"primario":"#b83280","fondo":"#fff6fb"}', '{"item_singular":"clase","item_plural":"clases","menu_items":"Clases","titulo_items":"Clases y horarios"}');
