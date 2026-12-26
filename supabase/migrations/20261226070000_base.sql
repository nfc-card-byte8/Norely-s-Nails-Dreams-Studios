-- Base compartida: cuentas y roles, formación, acceso por pago, prácticas,
-- certificados, tienda y soporte técnico.
--
-- Reglas generales:
--  * Toda tabla de `public` lleva RLS y permisos explícitos por rol.
--  * Las funciones que usan las políticas viven en `private`, que la API no expone.
--  * Los precios van en céntimos. Un precio nulo se muestra como «a consultar».

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- Nada nuevo se expone por defecto: cada migración concede lo que necesite.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
-- Sin «in schema» a propósito: el permiso global de PUBLIC no se quita por esquema.
alter default privileges revoke execute on functions from public;

create type public.user_role as enum ('client', 'admin', 'support');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type public.order_status as enum ('pending', 'paid', 'fulfilled', 'cancelled', 'refunded');
create type public.submission_status as enum ('submitted', 'approved', 'rejected');
create type public.video_source as enum ('storage', 'external');

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

---------------------------------------------------------------------------
-- Cuentas
---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 30),
  role public.user_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);

-- El rol nunca se lee de los datos del registro: esos los escribe quien se registra.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''),
          left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.sync_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.sync_user_email();

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = (select auth.uid()) and role = 'admin');
$$;

---------------------------------------------------------------------------
-- Formación: curso > nivel > módulo > clase
---------------------------------------------------------------------------

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (title <> ''),
  summary text not null default '',
  description text not null default '',
  cover_path text,
  position integer not null default 0,
  published boolean not null default false,
  price_cents integer check (price_cents > 0),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.levels (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses on delete cascade,
  title text not null check (title <> ''),
  summary text not null default '',
  position integer not null default 0,
  published boolean not null default false,
  price_cents integer check (price_cents > 0),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index levels_course_idx on public.levels (course_id, position);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references public.levels on delete cascade,
  title text not null check (title <> ''),
  summary text not null default '',
  position integer not null default 0,
  published boolean not null default false,
  price_cents integer check (price_cents > 0),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index modules_level_idx on public.modules (level_id, position);

-- Título y resumen son públicos (el temario). El contenido de pago está en
-- lesson_contents, lesson_videos y lesson_guides.
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules on delete cascade,
  title text not null check (title <> ''),
  summary text not null default '',
  position integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lessons_module_idx on public.lessons (module_id, position);

create table public.lesson_contents (
  lesson_id uuid primary key references public.lessons on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now()
);

create table public.lesson_videos (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  title text not null check (title <> ''),
  source public.video_source not null default 'storage',
  storage_path text,
  external_url text check (external_url ~ '^https://'),
  duration_seconds integer check (duration_seconds > 0),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  check ((source = 'storage' and storage_path is not null and external_url is null)
      or (source = 'external' and external_url is not null and storage_path is null))
);
create index lesson_videos_lesson_idx on public.lesson_videos (lesson_id, position);

create table public.lesson_guides (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  title text not null check (title <> ''),
  storage_path text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index lesson_guides_lesson_idx on public.lesson_guides (lesson_id, position);

---------------------------------------------------------------------------
-- Tienda
---------------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (name <> ''),
  description text not null default '',
  image_path text,
  price_cents integer check (price_cents > 0),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  stock integer not null default 0 check (stock >= 0),
  position integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pedidos y pagos sobreviven a la cuenta y al artículo: guardan copia de lo necesario.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete set null,
  customer_email text not null,
  status public.order_status not null default 'pending',
  total_cents integer not null check (total_cents >= 0),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  shipping jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  product_id uuid references public.products on delete set null,
  name text not null,
  unit_price_cents integer not null check (unit_price_cents > 0),
  quantity integer not null check (quantity > 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

---------------------------------------------------------------------------
-- Pagos y acceso al contenido
---------------------------------------------------------------------------

-- Solo escribe el servidor (webhook de Stripe).
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete set null,
  customer_email text not null,
  description text not null,
  course_id uuid references public.courses on delete set null,
  level_id uuid references public.levels on delete set null,
  module_id uuid references public.modules on delete set null,
  order_id uuid references public.orders on delete set null,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  status public.payment_status not null default 'pending',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- «<= 1» y no «= 1»: al borrar un curso la referencia queda vacía.
  check (num_nonnulls(course_id, level_id, module_id, order_id) <= 1)
);
create index payments_user_idx on public.payments (user_id, created_at desc);
create index payments_status_idx on public.payments (status, created_at desc);
create index payments_course_idx on public.payments (course_id);
create index payments_level_idx on public.payments (level_id);
create index payments_module_idx on public.payments (module_id);
create index payments_order_idx on public.payments (order_id);

-- Eventos de Stripe ya tratados, para no aplicar dos veces el mismo.
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- «Estar al día» = tener una concesión vigente sobre el curso, el nivel o el módulo.
-- Con pagos periódicos, cada cobro amplía expires_at. Sin expires_at no caduca.
create table public.access_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  course_id uuid references public.courses on delete cascade,
  level_id uuid references public.levels on delete cascade,
  module_id uuid references public.modules on delete cascade,
  payment_id uuid references public.payments on delete set null,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(course_id, level_id, module_id) = 1),
  check (expires_at > starts_at)
);
create index access_grants_user_idx on public.access_grants (user_id);
create index access_grants_course_idx on public.access_grants (course_id);
create index access_grants_level_idx on public.access_grants (level_id);
create index access_grants_module_idx on public.access_grants (module_id);
create index access_grants_payment_idx on public.access_grants (payment_id);

create function private.has_module_access(p_module uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1
    from public.modules m
    join public.levels l on l.id = m.level_id
    join public.courses c on c.id = l.course_id
    join public.access_grants g
      on g.module_id = m.id or g.level_id = l.id or g.course_id = c.id
    where m.id = p_module
      and m.published and l.published and c.published
      and g.user_id = (select auth.uid())
      and g.revoked_at is null
      and g.starts_at <= now()
      and (g.expires_at is null or g.expires_at > now())
  );
$$;

create function private.has_lesson_access(p_lesson uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1 from public.lessons le
    where le.id = p_lesson and le.published
      and private.has_module_access(le.module_id)
  );
$$;

-- Acceso a algo del nivel: basta un módulo.
create function private.has_level_access(p_level uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1 from public.modules m
    where m.level_id = p_level and private.has_module_access(m.id)
  );
$$;

---------------------------------------------------------------------------
-- Progreso y prácticas
---------------------------------------------------------------------------

create table public.lesson_progress (
  user_id uuid not null references public.profiles on delete cascade,
  lesson_id uuid not null references public.lessons on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index lesson_progress_lesson_idx on public.lesson_progress (lesson_id);

create table public.practices (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references public.levels on delete cascade,
  title text not null check (title <> ''),
  instructions text not null default '',
  position integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index practices_level_idx on public.practices (level_id, position);

create table public.practice_submissions (
  id uuid primary key default gen_random_uuid(),
  practice_id uuid not null references public.practices on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  note text not null default '' check (char_length(note) <= 2000),
  status public.submission_status not null default 'submitted',
  score integer check (score between 0 and 100),
  feedback text not null default '',
  reviewed_by uuid references public.profiles on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
-- Se puede repetir tras un «rejected», pero no hay dos entregas abiertas a la vez.
create unique index practice_submissions_open_idx
  on public.practice_submissions (practice_id, user_id) where status <> 'rejected';
create index practice_submissions_user_idx on public.practice_submissions (user_id);
create index practice_submissions_status_idx on public.practice_submissions (status, created_at);
create index practice_submissions_reviewer_idx on public.practice_submissions (reviewed_by);

create table public.submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.practice_submissions on delete cascade,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
create index submission_files_submission_idx on public.submission_files (submission_id);

create function private.stamp_review() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'submitted' then
    new.reviewed_by := null;
    new.reviewed_at := null;
  else
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end $$;
create trigger practice_submissions_review before update of status, score, feedback
  on public.practice_submissions for each row execute function private.stamp_review();

-- Nivel completado: todas sus clases publicadas están hechas (y hay al menos una).
create function private.level_completed(p_user uuid, p_level uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) > 0 and count(*) = count(lp.lesson_id)
  from public.lessons le
  join public.modules m on m.id = le.module_id
  left join public.lesson_progress lp on lp.lesson_id = le.id and lp.user_id = p_user
  where m.level_id = p_level and m.published and le.published;
$$;

-- Nivel aprobado: todas sus prácticas publicadas tienen una entrega aprobada.
create function private.level_approved(p_user uuid, p_level uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) > 0 and count(*) = count(s.id)
  from public.practices p
  left join public.practice_submissions s
    on s.practice_id = p.id and s.user_id = p_user and s.status = 'approved'
  where p.level_id = p_level and p.published;
$$;

create function private.course_approved(p_user uuid, p_course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) > 0 and bool_and(private.level_approved(p_user, l.id))
  from public.levels l where l.course_id = p_course and l.published;
$$;

-- Lo que la app puede preguntar. Una alumna solo sobre sí misma; admin sobre cualquiera.
create function public.level_status(p_level uuid, p_user uuid default auth.uid())
returns table (completed boolean, approved boolean)
language sql stable security definer set search_path = '' as $$
  select private.level_completed(p_user, p_level), private.level_approved(p_user, p_level)
  where p_user = (select auth.uid()) or private.is_admin();
$$;

create function public.can_access_lesson(p_lesson uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_lesson_access(p_lesson);
$$;

create function public.can_access_module(p_module uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_module_access(p_module);
$$;

---------------------------------------------------------------------------
-- Certificados
---------------------------------------------------------------------------

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  user_id uuid references public.profiles on delete set null,
  level_id uuid references public.levels on delete set null,
  course_id uuid references public.courses on delete set null,
  student_name text not null check (student_name <> ''),
  title text not null check (title <> ''),
  storage_path text,
  issued_by uuid references public.profiles on delete set null default auth.uid(),
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (num_nonnulls(level_id, course_id) <= 1)
);
create unique index certificates_level_idx on public.certificates (user_id, level_id) where revoked_at is null;
create unique index certificates_course_idx on public.certificates (user_id, course_id) where revoked_at is null;
create index certificates_level_fk_idx on public.certificates (level_id);
create index certificates_course_fk_idx on public.certificates (course_id);
create index certificates_issuer_idx on public.certificates (issued_by);

-- Vale para cualquier vía de alta, también la clave de servidor.
create function private.check_certificate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is null or num_nonnulls(new.level_id, new.course_id) <> 1 then
    raise exception 'El certificado necesita una alumna y un nivel o un curso'
      using errcode = 'check_violation';
  end if;
  if not coalesce(case when new.level_id is not null
                  then private.level_approved(new.user_id, new.level_id)
                  else private.course_approved(new.user_id, new.course_id) end, false) then
    raise exception 'Faltan prácticas por aprobar' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger certificates_check before insert on public.certificates
  for each row execute function private.check_certificate();

---------------------------------------------------------------------------
-- Soporte técnico: cuenta autorizada + clave
-- La clave está en la variable SUPPORT_ACCESS_KEY del servidor, nunca aquí.
---------------------------------------------------------------------------

create table private.support_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);
create index support_attempts_user_idx on private.support_attempts (user_id, created_at);

-- El desbloqueo queda atado a una sesión concreta y dura 8 horas.
create table private.support_sessions (
  session_id uuid primary key,
  user_id uuid not null references public.profiles on delete cascade,
  expires_at timestamptz not null
);
create index support_sessions_user_idx on private.support_sessions (user_id);
alter table private.support_attempts enable row level security;
alter table private.support_sessions enable row level security;

-- El servidor compara la clave y pasa el resultado. Tras 5 fallos en 15 minutos
-- la respuesta es 'locked' aunque la clave sea buena.
create function public.register_support_attempt(p_user uuid, p_session uuid, p_ok boolean)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('support:' || p_user::text, 0));
  if not exists (select 1 from public.profiles
                 where id = p_user and role in ('support', 'admin')) then
    return 'denied';
  end if;
  if (select count(*) from private.support_attempts
      where user_id = p_user and created_at > now() - interval '15 minutes') >= 5 then
    return 'locked';
  end if;
  if p_ok is not true then
    insert into private.support_attempts (user_id) values (p_user);
    return 'wrong';
  end if;
  delete from private.support_attempts where user_id = p_user;
  delete from private.support_sessions where expires_at < now();
  insert into private.support_sessions (session_id, user_id, expires_at)
  values (p_session, p_user, now() + interval '8 hours')
  on conflict (session_id) do update
    set user_id = excluded.user_id, expires_at = excluded.expires_at;
  return 'ok';
end $$;

-- Para las políticas del área de soporte.
create function private.is_support() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.support_sessions s
    join public.profiles p on p.id = s.user_id
    where s.session_id = (select nullif(auth.jwt() ->> 'session_id', ''))::uuid
      and s.user_id = (select auth.uid())
      and s.expires_at > now()
      and p.role in ('support', 'admin')
  );
$$;

create function public.support_unlocked() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_support();
$$;

---------------------------------------------------------------------------
-- Cambio de rol: solo administración, y nunca puede quedar la academia sin ella
---------------------------------------------------------------------------

create function public.set_user_role(p_user uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Solo administración puede cambiar roles' using errcode = 'insufficient_privilege';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('set_user_role', 0));
  if p_role <> 'admin' and not exists (
    select 1 from public.profiles where role = 'admin' and id <> p_user) then
    raise exception 'Tiene que quedar al menos una cuenta de administración'
      using errcode = 'check_violation';
  end if;
  update public.profiles set role = p_role where id = p_user;
end $$;

---------------------------------------------------------------------------
-- updated_at
---------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['profiles','courses','levels','modules','lessons','lesson_contents',
                           'products','orders','payments','practices'] loop
    execute format('create trigger touch_updated_at before update on public.%I
                    for each row execute function private.touch_updated_at()', t);
  end loop;
end $$;

---------------------------------------------------------------------------
-- Permisos y RLS
---------------------------------------------------------------------------

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated, service_role;
revoke execute on function private.level_completed(uuid, uuid), private.level_approved(uuid, uuid),
  private.course_approved(uuid, uuid) from authenticated;
grant execute on function private.is_admin() to anon;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.level_status(uuid, uuid), public.can_access_lesson(uuid),
  public.can_access_module(uuid), public.support_unlocked(),
  public.set_user_role(uuid, public.user_role) to authenticated;
grant execute on function public.register_support_attempt(uuid, uuid, boolean) to service_role;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;

  -- Contenido que administración gestiona por completo.
  foreach t in array array['courses','levels','modules','lessons','lesson_contents','lesson_videos',
                           'lesson_guides','practices','products','access_grants'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "admin inserta" on public.%I for insert to authenticated
                    with check ((select private.is_admin()))', t);
    execute format('create policy "admin modifica" on public.%I for update to authenticated
                    using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy "admin elimina" on public.%I for delete to authenticated
                    using ((select private.is_admin()))', t);
  end loop;
end $$;

-- Cuentas. El rol y el correo no se pueden escribir desde la API.
grant select, update (full_name, phone) on public.profiles to authenticated;
create policy "ver la propia o admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "modificar la propia o admin" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

-- Temario y artículos: visibles sin cuenta. Cada subconsulta aplica la política
-- de la tabla superior, así que ocultar un curso oculta todo lo que contiene.
grant select on public.courses, public.levels, public.modules, public.lessons, public.products to anon;
create policy "ver publicado" on public.courses for select to anon, authenticated
  using (published or (select private.is_admin()));
create policy "ver publicado" on public.levels for select to anon, authenticated
  using ((published and exists (select 1 from public.courses c where c.id = course_id))
         or (select private.is_admin()));
create policy "ver publicado" on public.modules for select to anon, authenticated
  using ((published and exists (select 1 from public.levels l where l.id = level_id))
         or (select private.is_admin()));
create policy "ver publicado" on public.lessons for select to anon, authenticated
  using ((published and exists (select 1 from public.modules m where m.id = module_id))
         or (select private.is_admin()));
create policy "ver publicado" on public.products for select to anon, authenticated
  using (published or (select private.is_admin()));

-- Contenido de pago.
create policy "ver con acceso" on public.lesson_contents for select to authenticated
  using (private.has_lesson_access(lesson_id));
create policy "ver con acceso" on public.lesson_videos for select to authenticated
  using (private.has_lesson_access(lesson_id));
create policy "ver con acceso" on public.lesson_guides for select to authenticated
  using (private.has_lesson_access(lesson_id));
create policy "ver con acceso" on public.practices for select to authenticated
  using ((published and private.has_level_access(level_id)) or (select private.is_admin()));
create policy "ver los propios o admin" on public.access_grants for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Pagos y pedidos: los escribe el servidor.
grant select on public.payments, public.orders, public.order_items to authenticated;
grant update (status, shipping) on public.orders to authenticated;
create policy "ver los propios o admin" on public.payments for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "ver los propios o admin" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "admin modifica" on public.orders for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "ver los propios o admin" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

-- Progreso.
grant select, delete, insert (user_id, lesson_id) on public.lesson_progress to authenticated;
create policy "ver el propio o admin" on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "marcar con acceso" on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and private.has_lesson_access(lesson_id));
create policy "desmarcar el propio" on public.lesson_progress for delete to authenticated
  using (user_id = (select auth.uid()));

-- Prácticas.
create function private.can_submit_practice(p_practice uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.practices p
    where p.id = p_practice and p.published
      and private.has_level_access(p.level_id)
      and private.level_completed((select auth.uid()), p.level_id));
$$;
grant execute on function private.can_submit_practice(uuid) to authenticated, service_role;

grant select, delete, insert (id, practice_id, user_id, note), update (status, score, feedback)
  on public.practice_submissions to authenticated;
create policy "ver las propias o admin" on public.practice_submissions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "entregar con el nivel completado" on public.practice_submissions for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_submit_practice(practice_id));
create policy "admin valora" on public.practice_submissions for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin elimina" on public.practice_submissions for delete to authenticated
  using ((select private.is_admin()));

grant select, delete, insert (submission_id, storage_path) on public.submission_files to authenticated;
create policy "ver los propios o admin" on public.submission_files for select to authenticated
  using (exists (select 1 from public.practice_submissions s where s.id = submission_id));
create policy "adjuntar a la propia sin valorar" on public.submission_files for insert to authenticated
  with check (split_part(storage_path, '/', 1) = (select auth.uid())::text
    and exists (select 1 from public.practice_submissions s
                where s.id = submission_id and s.user_id = (select auth.uid())
                  and s.status = 'submitted'));
create policy "admin elimina" on public.submission_files for delete to authenticated
  using ((select private.is_admin()));

-- Certificados.
grant select, insert (user_id, level_id, course_id, student_name, title, storage_path),
  update (storage_path, revoked_at) on public.certificates to authenticated;
create policy "ver los propios o admin" on public.certificates for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "admin emite" on public.certificates for insert to authenticated
  with check ((select private.is_admin()));
create policy "admin modifica" on public.certificates for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

---------------------------------------------------------------------------
-- Archivos
-- Rutas:  lesson-videos y lesson-guides  {lesson_id}/...
--         practice-files                 {user_id}/{practice_id}/...
--         certificates                   {user_id}/...
---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, allowed_mime_types) values
  ('public-media', 'public-media', true, array['image/jpeg','image/png','image/webp','image/avif']),
  ('lesson-videos', 'lesson-videos', false, array['video/mp4','video/webm','video/quicktime']),
  ('lesson-guides', 'lesson-guides', false, array['application/pdf']),
  ('practice-files', 'practice-files', false,
    array['image/jpeg','image/png','image/webp','image/heic','video/mp4','video/quicktime','application/pdf']),
  ('certificates', 'certificates', false, array['application/pdf']);

-- La primera carpeta como uuid, o nulo si no lo es (en vez de un error).
create function private.first_folder_uuid(p_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
              then split_part(p_name, '/', 1)::uuid end;
$$;
grant execute on function private.first_folder_uuid(text) to authenticated, service_role;

create policy "nnds admin ve" on storage.objects for select to authenticated
  using (bucket_id in ('public-media','lesson-videos','lesson-guides','practice-files','certificates')
         and (select private.is_admin()));
create policy "nnds admin sube" on storage.objects for insert to authenticated
  with check (bucket_id in ('public-media','lesson-videos','lesson-guides','certificates')
              and (select private.is_admin()));
create policy "nnds admin modifica" on storage.objects for update to authenticated
  using (bucket_id in ('public-media','lesson-videos','lesson-guides','certificates')
         and (select private.is_admin()))
  with check (bucket_id in ('public-media','lesson-videos','lesson-guides','certificates')
              and (select private.is_admin()));
create policy "nnds admin elimina" on storage.objects for delete to authenticated
  using (bucket_id in ('public-media','lesson-videos','lesson-guides','practice-files','certificates')
         and (select private.is_admin()));
create policy "nnds alumna ve clases" on storage.objects for select to authenticated
  using (bucket_id in ('lesson-videos','lesson-guides')
         and private.has_lesson_access(private.first_folder_uuid(name)));
create policy "nnds alumna ve lo suyo" on storage.objects for select to authenticated
  using (bucket_id in ('practice-files','certificates')
         and private.first_folder_uuid(name) = (select auth.uid()));
create policy "nnds alumna sube practicas" on storage.objects for insert to authenticated
  with check (bucket_id = 'practice-files'
    and private.first_folder_uuid(name) = (select auth.uid())
    and private.can_submit_practice(private.first_folder_uuid(split_part(name, '/', 2))));
