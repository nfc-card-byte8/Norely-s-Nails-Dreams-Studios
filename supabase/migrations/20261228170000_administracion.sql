-- Panel de administración: buscar, crear, ordenar y eliminar contenido, y saber
-- qué alumnas pueden recibir certificado.
--
-- Salvo certificate_candidates, estas funciones corren con los permisos de quien
-- las llama: las políticas de la migración base siguen decidiendo.

create extension if not exists unaccent with schema extensions;

-- ¿Aparecen todas las palabras de la búsqueda? Sin distinguir tildes ni mayúsculas.
create function private.matches(p_text text, p_query text) returns boolean
language sql stable set search_path = '' as $$
  select not exists (
    select 1
    from regexp_split_to_table(lower(extensions.unaccent(coalesce(p_query, ''))), '\s+') w
    where w <> '' and strpos(lower(extensions.unaccent(coalesce(p_text, ''))), w) = 0
  );
$$;

create function private.slugify(p_text text) returns text
language sql stable set search_path = '' as $$
  select coalesce(nullif(trim(both '-' from left(
    regexp_replace(lower(extensions.unaccent(p_text)), '[^a-z0-9]+', '-', 'g'), 60)), ''), 'sin-titulo');
$$;

---------------------------------------------------------------------------
-- Tipos de contenido y su tabla
---------------------------------------------------------------------------

create type public.content_kind as enum
  ('course', 'level', 'module', 'lesson', 'video', 'guide', 'practice', 'product');

create function private.content_table(p_kind public.content_kind)
returns table (name text, parent text, label text)
language sql immutable set search_path = '' as $$
  select v.name, v.parent, v.label from (values
    ('course',   'courses',       null,        'title'),
    ('level',    'levels',        'course_id', 'title'),
    ('module',   'modules',       'level_id',  'title'),
    ('lesson',   'lessons',       'module_id', 'title'),
    ('video',    'lesson_videos', 'lesson_id', 'title'),
    ('guide',    'lesson_guides', 'lesson_id', 'title'),
    ('practice', 'practices',     'level_id',  'title'),
    ('product',  'products',      null,        'name')
  ) v(kind, name, parent, label) where v.kind = p_kind::text;
$$;

---------------------------------------------------------------------------
-- Crear y ordenar
---------------------------------------------------------------------------

-- Crea el elemento oculto y al final de su lista. Vídeos y guías se crean aparte,
-- porque necesitan su archivo.
create function public.create_content(p_kind public.content_kind, p_title text, p_parent uuid default null)
returns uuid language plpgsql set search_path = '' as $$
declare
  t record;
  v_id uuid;
  v_base text := private.slugify(p_title);
  v_slug text := v_base;
  n int := 1;
begin
  if p_kind in ('video', 'guide') then
    raise exception 'Vídeos y guías se crean con su archivo' using errcode = 'invalid_parameter_value';
  end if;
  select * into t from private.content_table(p_kind);
  perform pg_advisory_xact_lock(hashtextextended('content:' || t.name || coalesce(p_parent::text, ''), 0));

  if t.parent is not null then
    execute format('insert into public.%I (%I, title, position)
      select $1, $2, coalesce(max(position) + 1, 0) from public.%1$I where %2$I = $1 returning id',
      t.name, t.parent) into v_id using p_parent, p_title;
    return v_id;
  end if;

  loop
    begin
      execute format('insert into public.%I (slug, %I, position)
        select $1, $2, coalesce(max(position) + 1, 0) from public.%1$I returning id',
        t.name, t.label) into v_id using v_slug, p_title;
      return v_id;
    exception when unique_violation then
      n := n + 1;
      v_slug := v_base || '-' || n;
    end;
  end loop;
end $$;

-- Cambia el sitio con el vecino de arriba (-1) o de abajo (1) y renumera la lista.
create function public.move_content(p_kind public.content_kind, p_id uuid, p_step integer)
returns void language plpgsql set search_path = '' as $$
declare
  t record;
  v_parent uuid;
  v_ids uuid[];
  i int;
begin
  if p_step not in (-1, 1) then
    raise exception 'El paso es -1 o 1' using errcode = 'invalid_parameter_value';
  end if;
  select * into t from private.content_table(p_kind);
  if t.parent is not null then
    execute format('select %I from public.%I where id = $1', t.parent, t.name) into v_parent using p_id;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('content:' || t.name || coalesce(v_parent::text, ''), 0));
  execute format('select array_agg(id order by position, created_at, id) from public.%I where %s',
    t.name, case when t.parent is null then 'true' else format('%I = $1', t.parent) end)
    into v_ids using v_parent;
  i := array_position(v_ids, p_id);
  if i is null or i + p_step not between 1 and cardinality(v_ids) then
    return;
  end if;
  v_ids[i] := v_ids[i + p_step];
  v_ids[i + p_step] := p_id;
  execute format('update public.%I x set position = o.n - 1
    from unnest($1) with ordinality o(id, n) where x.id = o.id and x.position <> o.n - 1', t.name)
    using v_ids;
end $$;

---------------------------------------------------------------------------
-- Eliminar
---------------------------------------------------------------------------

create function private.lessons_in(p_kind public.content_kind, p_id uuid) returns setof uuid
language sql stable set search_path = '' as $$
  select le.id from public.lessons le
  join public.modules m on m.id = le.module_id
  join public.levels l on l.id = m.level_id
  where p_id = case p_kind when 'course' then l.course_id when 'level' then l.id
                           when 'module' then m.id when 'lesson' then le.id end;
$$;

create function private.practices_in(p_kind public.content_kind, p_id uuid) returns setof uuid
language sql stable set search_path = '' as $$
  select p.id from public.practices p join public.levels l on l.id = p.level_id
  where p_id = case p_kind when 'course' then l.course_id when 'level' then l.id
                           when 'practice' then p.id end;
$$;

-- A quién afecta eliminar u ocultar algo, para avisar antes. `students` tiene acceso a esto o a
-- algo de dentro; `outer_students`, a algo que lo contiene (el curso de un nivel, por ejemplo).
create function public.content_impact(p_kind public.content_kind, p_id uuid)
returns table (lessons integer, students integer, outer_students integer, submissions integer)
language sql stable set search_path = '' as $$
  with node as (
    select l.course_id, l.id as level_id, null::uuid as module_id from public.levels l
      where p_kind = 'level' and l.id = p_id
    union all
    select l.course_id, l.id, m.id from public.modules m join public.levels l on l.id = m.level_id
      where (p_kind = 'module' and m.id = p_id)
         or (p_kind = 'lesson' and m.id = (select le.module_id from public.lessons le where le.id = p_id))
    union all
    select l.course_id, l.id, null from public.practices p join public.levels l on l.id = p.level_id
      where p_kind = 'practice' and p.id = p_id
  ), active as (
    select g.user_id, g.course_id, g.level_id, g.module_id,
           m.level_id as module_level, l.course_id as inner_course
    from public.access_grants g
    left join public.modules m on m.id = g.module_id
    left join public.levels l on l.id = coalesce(g.level_id, m.level_id)
    where g.revoked_at is null and (g.expires_at is null or g.expires_at > now())
  )
  select
    (select count(*)::int from private.lessons_in(p_kind, p_id)),
    (select count(distinct a.user_id)::int from active a
      where p_id = case p_kind when 'course' then coalesce(a.course_id, a.inner_course)
                               when 'level' then coalesce(a.level_id, a.module_level)
                               when 'module' then a.module_id end),
    (select count(distinct a.user_id)::int from active a join node n
      on a.course_id = n.course_id
      or (p_kind in ('module', 'lesson', 'practice') and a.level_id = n.level_id)
      or (p_kind = 'lesson' and a.module_id = n.module_id)
      or (p_kind = 'practice' and a.module_level = n.level_id)),
    (select count(*)::int from public.practice_submissions s
      where s.practice_id in (select private.practices_in(p_kind, p_id)));
$$;

-- Elimina y devuelve los archivos que quedan sueltos, para que la app los borre.
create function public.delete_content(p_kind public.content_kind, p_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  t record;
  v_files jsonb;
  v_deleted uuid;
begin
  select coalesce(jsonb_agg(jsonb_build_object('bucket', f.bucket, 'path', f.path)), '[]') into v_files
  from (
    select 'lesson-videos' as bucket, v.storage_path as path from public.lesson_videos v
      where v.lesson_id in (select private.lessons_in(p_kind, p_id)) or (p_kind = 'video' and v.id = p_id)
    union all
    select 'lesson-guides', g.storage_path from public.lesson_guides g
      where g.lesson_id in (select private.lessons_in(p_kind, p_id)) or (p_kind = 'guide' and g.id = p_id)
    union all
    select 'practice-files', sf.storage_path from public.submission_files sf
      join public.practice_submissions s on s.id = sf.submission_id
      where s.practice_id in (select private.practices_in(p_kind, p_id))
    union all
    select 'public-media', c.cover_path from public.courses c where p_kind = 'course' and c.id = p_id
    union all
    select 'public-media', p.image_path from public.products p where p_kind = 'product' and p.id = p_id
  ) f where f.path is not null;

  select * into t from private.content_table(p_kind);
  execute format('delete from public.%I where id = $1 returning id', t.name) into v_deleted using p_id;
  if v_deleted is null then
    raise exception 'Ese elemento ya no existe' using errcode = 'no_data_found';
  end if;
  return v_files;
end $$;

---------------------------------------------------------------------------
-- Buscar
---------------------------------------------------------------------------

create function public.search_content(p_query text)
returns table (kind public.content_kind, id uuid, title text, context text, published boolean)
language sql stable set search_path = '' as $$
  with tree as (
    select 'course'::public.content_kind as kind, c.id, c.title, '' as context, c.published,
           c.summary || ' ' || c.description as extra
      from public.courses c
    union all
    select 'level', l.id, l.title, c.title, l.published, l.summary
      from public.levels l join public.courses c on c.id = l.course_id
    union all
    select 'module', m.id, m.title, c.title || ' / ' || l.title, m.published, m.summary
      from public.modules m join public.levels l on l.id = m.level_id join public.courses c on c.id = l.course_id
    union all
    select 'practice', p.id, p.title, c.title || ' / ' || l.title, p.published, p.instructions
      from public.practices p join public.levels l on l.id = p.level_id join public.courses c on c.id = l.course_id
    union all
    select x.kind, x.id, x.title, c.title || ' / ' || l.title || ' / ' || m.title || x.lesson, le.published, x.extra
      from public.lessons le
      join public.modules m on m.id = le.module_id
      join public.levels l on l.id = m.level_id
      join public.courses c on c.id = l.course_id
      cross join lateral (
        select 'lesson'::public.content_kind as kind, le.id, le.title, '' as lesson, le.summary as extra
        union all
        select 'video', le.id, v.title, ' / ' || le.title, '' from public.lesson_videos v where v.lesson_id = le.id
        union all
        select 'guide', le.id, g.title, ' / ' || le.title, '' from public.lesson_guides g where g.lesson_id = le.id
      ) x
    union all
    select 'product', p.id, p.name, '', p.published, p.description from public.products p
  )
  select t.kind, t.id, t.title, t.context, t.published from tree t
  where private.matches(t.title || ' ' || t.context || ' ' || t.extra, p_query)
  -- Primero lo que coincide en el propio título.
  order by private.matches(t.title, p_query) desc, t.kind, t.title
  limit 100;
$$;
comment on function public.search_content is 'En vídeos y guías, id es el de su clase.';

-- has_access: tiene algún curso, nivel o módulo vigente ahora mismo.
create function public.search_profiles(p_query text)
returns table (id uuid, full_name text, email text, phone text, role public.user_role,
               created_at timestamptz, has_access boolean)
language sql stable set search_path = '' as $$
  select p.id, p.full_name, p.email, p.phone, p.role, p.created_at, exists (
    select 1 from public.access_grants g
    where g.user_id = p.id and g.revoked_at is null and g.starts_at <= now()
      and (g.expires_at is null or g.expires_at > now()))
  from public.profiles p
  where private.matches(p.full_name || ' ' || p.email || ' ' || coalesce(p.phone, ''), p_query);
$$;

create function public.search_products(p_query text) returns setof public.products
language sql stable set search_path = '' as $$
  select * from public.products p where private.matches(p.name || ' ' || p.description, p_query);
$$;

create function public.search_submissions(p_query text) returns setof public.practice_submissions
language sql stable set search_path = '' as $$
  select s.* from public.practice_submissions s
  join public.profiles u on u.id = s.user_id
  join public.practices p on p.id = s.practice_id
  where private.matches(u.full_name || ' ' || u.email || ' ' || p.title, p_query);
$$;

create function public.search_certificates(p_query text) returns setof public.certificates
language sql stable set search_path = '' as $$
  select * from public.certificates c
  where private.matches(c.student_name || ' ' || c.title || ' ' || c.code, p_query);
$$;

create function public.search_orders(p_query text) returns setof public.orders
language sql stable set search_path = '' as $$
  select o.* from public.orders o left join public.profiles u on u.id = o.user_id
  where private.matches(o.customer_email || ' ' || coalesce(u.full_name, '') || ' ' || o.id::text, p_query);
$$;

---------------------------------------------------------------------------
-- Certificados que se pueden emitir ya
---------------------------------------------------------------------------

-- Con todas las prácticas aprobadas y sin certificado vigente. Un curso solo cuenta
-- aparte si tiene más de un nivel; si no, sería el mismo certificado dos veces.
create function public.certificate_candidates(p_user uuid default null)
returns table (user_id uuid, student_name text, email text, level_id uuid, course_id uuid, title text)
language sql stable security definer set search_path = '' as $$
  with approved as (
    select distinct s.user_id, l.id as level_id, l.course_id
    from public.practice_submissions s
    join public.practices p on p.id = s.practice_id
    join public.levels l on l.id = p.level_id
    where s.status = 'approved' and (select private.is_admin())
      and (p_user is null or s.user_id = p_user)
      and private.level_approved(s.user_id, l.id)
  ), candidates as (
    select a.user_id, a.level_id, null::uuid as course_id, c.title || ': ' || l.title as title
    from approved a
    join public.levels l on l.id = a.level_id
    join public.courses c on c.id = a.course_id
    union all
    select distinct a.user_id, null::uuid, a.course_id, c.title
    from approved a join public.courses c on c.id = a.course_id
    where private.course_approved(a.user_id, a.course_id)
      and (select count(*) from public.levels l where l.course_id = a.course_id and l.published) > 1
  )
  select k.user_id, u.full_name, u.email, k.level_id, k.course_id, k.title
  from candidates k join public.profiles u on u.id = k.user_id
  where not exists (
    select 1 from public.certificates x
    where x.user_id = k.user_id and x.revoked_at is null
      and (x.level_id = k.level_id or x.course_id = k.course_id))
  order by u.full_name, k.title;
$$;

---------------------------------------------------------------------------
-- Permisos
---------------------------------------------------------------------------

grant execute on function private.matches(text, text), private.slugify(text),
  private.content_table(public.content_kind), private.lessons_in(public.content_kind, uuid),
  private.practices_in(public.content_kind, uuid) to authenticated, service_role;

grant execute on function
  public.create_content(public.content_kind, text, uuid),
  public.move_content(public.content_kind, uuid, integer),
  public.content_impact(public.content_kind, uuid),
  public.delete_content(public.content_kind, uuid),
  public.search_content(text), public.search_profiles(text), public.search_products(text),
  public.search_submissions(text), public.search_certificates(text), public.search_orders(text),
  public.certificate_candidates(uuid) to authenticated;
