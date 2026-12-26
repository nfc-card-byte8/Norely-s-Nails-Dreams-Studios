-- Área de alumnas: qué módulos tiene abiertos quien pregunta, y entrega de
-- prácticas con sus archivos en una sola operación.

-- Los módulos abiertos ahora mismo. La misma regla que protege el contenido.
create function public.accessible_modules() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.id from public.modules m where private.has_module_access(m.id);
$$;

-- Entrega y archivos, todo o nada. Va con los permisos de quien llama: las políticas
-- siguen exigiendo pago al día, nivel completado y carpeta propia.
create function public.submit_practice(p_practice uuid, p_note text, p_paths text[])
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := gen_random_uuid();
  v_prefix text := auth.uid()::text || '/' || p_practice::text || '/';
begin
  if coalesce(cardinality(p_paths), 0) not between 1 and 5 then
    raise exception 'Adjunta entre 1 y 5 archivos' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from unnest(p_paths) as p(path)
    where p.path is null or not starts_with(p.path, v_prefix)
      or not exists (select 1 from storage.objects o
                     where o.bucket_id = 'practice-files' and o.name = p.path)
  ) then
    raise exception 'Falta algún archivo de la entrega' using errcode = 'check_violation';
  end if;
  insert into public.practice_submissions (id, practice_id, user_id, note)
  values (v_id, p_practice, auth.uid(), coalesce(p_note, ''));
  insert into public.submission_files (submission_id, storage_path)
  select v_id, p.path from unnest(p_paths) as p(path);
  return v_id;
end $$;

revoke execute on function public.accessible_modules(), public.submit_practice(uuid, text, text[])
  from public, anon;
grant execute on function public.accessible_modules(), public.submit_practice(uuid, text, text[])
  to authenticated;

-- Quien ya entregó una práctica sigue viendo su enunciado junto a la valoración,
-- aunque después venza el pago.
create policy "ver las que entregó" on public.practices for select to authenticated
  using (exists (select 1 from public.practice_submissions s
                 where s.practice_id = practices.id and s.user_id = (select auth.uid())));
