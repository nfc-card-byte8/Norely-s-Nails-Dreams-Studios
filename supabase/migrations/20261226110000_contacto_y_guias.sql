-- Consultas: el límite pasa a contarse por conexión, para que una sola no agote el de todas.
-- De la conexión solo se guarda una huella con clave, y se borra al cabo de una hora.
create table private.contact_attempts (
  id bigint generated always as identity primary key,
  origin text not null,
  created_at timestamptz not null default now()
);
create index contact_attempts_origin_idx on private.contact_attempts (origin, created_at);
alter table private.contact_attempts enable row level security;

drop function public.create_contact_request(text, text, text, text, uuid);

-- Solo la llama el servidor. Cada hora admite 3 consultas por correo y 5 por conexión.
-- El tope de 1000 en total solo evita que un ataque repartido llene la base de datos.
-- Devuelve false si se ha llegado al límite.
create function public.create_contact_request(
  p_name text, p_email text, p_message text, p_phone text default null, p_course uuid default null,
  p_origin text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('contact_requests', 0));
  delete from private.contact_attempts where created_at <= now() - interval '1 hour';
  if (select count(*) >= 1000 or count(*) filter (where lower(email) = lower(p_email)) >= 3
      from public.contact_requests where created_at > now() - interval '1 hour')
    or (select count(*) >= 5 from private.contact_attempts where origin = p_origin) then
    return false;
  end if;
  insert into public.contact_requests (name, email, phone, course_id, message)
  values (p_name, p_email, p_phone, p_course, p_message);
  if p_origin is not null then
    insert into private.contact_attempts (origin) values (p_origin);
  end if;
  return true;
end $$;
revoke execute on function public.create_contact_request(text, text, text, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.create_contact_request(text, text, text, text, uuid, text) to service_role;

-- Las guías solo salen por la app (/alumna/guias/[id]), que entrega la copia protegida.
drop policy "nnds alumna ve clases" on storage.objects;
create policy "nnds alumna ve videos" on storage.objects for select to authenticated
  using (bucket_id = 'lesson-videos'
         and private.has_lesson_access(private.first_folder_uuid(name)));
