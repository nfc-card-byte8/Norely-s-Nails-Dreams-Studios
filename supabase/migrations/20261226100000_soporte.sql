-- Soporte técnico: incidencias que envían las cuentas y errores que registra la app.
-- Todo lo interno exige private.is_support(): cuenta autorizada y clave en esta sesión.

create type public.ticket_status as enum ('open', 'in_progress', 'resolved');
create type public.ticket_priority as enum ('low', 'normal', 'high');
create type public.ticket_category as enum ('account', 'classes', 'practices', 'payments', 'shop', 'other');

---------------------------------------------------------------------------
-- Incidencias
---------------------------------------------------------------------------

-- El nombre y el correo son una copia: soporte no puede leer `profiles`.
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  reporter_id uuid default auth.uid() references public.profiles on delete set null,
  contact_name text not null default '',
  contact_email text not null default '',
  category public.ticket_category not null default 'other',
  subject text not null check (char_length(btrim(subject)) between 3 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 4000),
  status public.ticket_status not null default 'open',
  priority public.ticket_priority not null default 'normal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search text generated always as
    (lower(number::text || ' ' || subject || ' ' || contact_name || ' ' || contact_email)) stored
);
create index support_tickets_status_idx on public.support_tickets (status, created_at desc);
create index support_tickets_reporter_idx on public.support_tickets (reporter_id, created_at desc);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets on delete cascade,
  author_id uuid default auth.uid() references public.profiles on delete set null,
  from_support boolean not null default false,
  -- Una nota interna solo la ve soporte.
  internal boolean not null default false,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index support_messages_ticket_idx on public.support_messages (ticket_id, created_at);
create index support_messages_author_idx on public.support_messages (author_id, created_at);

create trigger touch_updated_at before update on public.support_tickets
  for each row execute function private.touch_updated_at();

create function private.prepare_ticket() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.reporter_id is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ticket:' || new.reporter_id::text, 0));
  if (select count(*) from public.support_tickets
      where reporter_id = new.reporter_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Demasiadas incidencias en un día' using errcode = 'P0001', hint = 'ticket_limit';
  end if;
  select full_name, email into new.contact_name, new.contact_email
  from public.profiles where id = new.reporter_id;
  return new;
end $$;
create trigger support_tickets_prepare before insert on public.support_tickets
  for each row execute function private.prepare_ticket();

create function private.prepare_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.from_support := private.is_support();
  if not new.from_support and new.author_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('ticket:' || new.author_id::text, 0));
    if (select count(*) from public.support_messages
        where author_id = new.author_id and created_at > now() - interval '1 day') >= 50 then
      raise exception 'Demasiados mensajes en un día' using errcode = 'P0001', hint = 'ticket_limit';
    end if;
  end if;
  return new;
end $$;
create trigger support_messages_prepare before insert on public.support_messages
  for each row execute function private.prepare_message();

-- Si quien avisó responde a una incidencia resuelta, se vuelve a abrir.
create function private.after_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.support_tickets
  set status = case when status = 'resolved' and not new.from_support then 'open' else status end,
      updated_at = now()
  where id = new.ticket_id;
  return null;
end $$;
create trigger support_messages_after after insert on public.support_messages
  for each row execute function private.after_message();

---------------------------------------------------------------------------
-- Errores de la app, agrupados. Los escribe el servidor (src/instrumentation.ts)
-- sin correos, identificadores ni direcciones con datos.
---------------------------------------------------------------------------

create table public.app_errors (
  fingerprint text primary key,
  message text not null,
  route text not null,
  kind text not null,
  -- Código que ve la persona en la pantalla de error.
  digest text,
  occurrences integer not null default 1,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index app_errors_last_seen_idx on public.app_errors (last_seen_at desc);

create function public.record_app_error(
  p_fingerprint text, p_message text, p_route text, p_kind text, p_digest text default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.app_errors where last_seen_at < now() - interval '90 days';
  insert into public.app_errors as e (fingerprint, message, route, kind, digest)
  values (left(p_fingerprint, 64), left(p_message, 500), left(p_route, 200), left(p_kind, 40), left(p_digest, 64))
  on conflict (fingerprint) do update
    set occurrences = e.occurrences + 1, last_seen_at = now(), resolved_at = null,
        message = excluded.message, digest = excluded.digest;
end $$;

---------------------------------------------------------------------------
-- Permisos y RLS
---------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['support_tickets', 'support_messages', 'app_errors'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

revoke execute on function private.prepare_ticket(), private.prepare_message(), private.after_message()
  from public, anon, authenticated;
revoke execute on function public.record_app_error(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_app_error(text, text, text, text, text) to service_role;

grant select, insert (category, subject, description), update (status, priority)
  on public.support_tickets to authenticated;
create policy "ver las propias o soporte" on public.support_tickets for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_support()));
create policy "abrir la propia" on public.support_tickets for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy "soporte gestiona" on public.support_tickets for update to authenticated
  using ((select private.is_support())) with check ((select private.is_support()));

grant select, insert (ticket_id, body, internal) on public.support_messages to authenticated;
create policy "ver los de las propias o soporte" on public.support_messages for select to authenticated
  using ((select private.is_support())
         or (not internal and exists (select 1 from public.support_tickets t
                                      where t.id = ticket_id and t.reporter_id = (select auth.uid()))));
create policy "responder en las propias o soporte" on public.support_messages for insert to authenticated
  with check (author_id = (select auth.uid())
    and ((select private.is_support())
         or (not internal and exists (select 1 from public.support_tickets t
                                      where t.id = ticket_id and t.reporter_id = (select auth.uid())))));

grant select, update (resolved_at) on public.app_errors to authenticated;
create policy "soporte ve" on public.app_errors for select to authenticated
  using ((select private.is_support()));
create policy "soporte marca" on public.app_errors for update to authenticated
  using ((select private.is_support())) with check ((select private.is_support()));
