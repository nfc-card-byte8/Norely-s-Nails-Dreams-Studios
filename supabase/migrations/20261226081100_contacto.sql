-- Consultas enviadas desde la web pública.
create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  phone text check (char_length(phone) <= 30),
  course_id uuid references public.courses on delete set null,
  message text not null check (char_length(message) between 1 and 2000),
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create index contact_requests_created_idx on public.contact_requests (created_at desc);
create index contact_requests_email_idx on public.contact_requests (lower(email), created_at);
create index contact_requests_course_idx on public.contact_requests (course_id);

alter table public.contact_requests enable row level security;
revoke all on public.contact_requests from anon, authenticated;
grant select, insert, update, delete on public.contact_requests to service_role;
grant select, delete, update (handled_at) on public.contact_requests to authenticated;
create policy "admin ve" on public.contact_requests for select to authenticated
  using ((select private.is_admin()));
create policy "admin modifica" on public.contact_requests for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin elimina" on public.contact_requests for delete to authenticated
  using ((select private.is_admin()));

-- Solo la llama el servidor. Frena el abuso: 3 consultas por correo y 60 en total cada hora.
-- Devuelve false si se ha llegado al límite.
create function public.create_contact_request(
  p_name text, p_email text, p_message text, p_phone text default null, p_course uuid default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('contact_requests', 0));
  if (select count(*) >= 60 or count(*) filter (where lower(email) = lower(p_email)) >= 3
      from public.contact_requests where created_at > now() - interval '1 hour') then
    return false;
  end if;
  insert into public.contact_requests (name, email, phone, course_id, message)
  values (p_name, p_email, p_phone, p_course, p_message);
  return true;
end $$;
revoke execute on function public.create_contact_request(text, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.create_contact_request(text, text, text, text, uuid) to service_role;
