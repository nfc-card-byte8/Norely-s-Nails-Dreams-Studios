-- Ocultar un curso, un nivel o un módulo deja de venderlo, pero quien ya lo pagó lo conserva.
-- Un acceso vigente ignora `published` en lo comprado y en lo que lo contiene. Lo que hay dentro
-- sí tiene que estar publicado: así quien compró un curso no ve los borradores.

create or replace function private.has_module_access(p_module uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1
    from public.modules m
    join public.levels l on l.id = m.level_id
    join public.access_grants g
      on g.module_id = m.id
      or (g.level_id = l.id and m.published)
      or (g.course_id = l.course_id and l.published and m.published)
    where m.id = p_module
      and g.user_id = (select auth.uid())
      and g.revoked_at is null
      and g.starts_at <= now()
      and (g.expires_at is null or g.expires_at > now())
  );
$$;

-- Acceso a algo del curso: basta un módulo.
create function private.has_course_access(p_course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin() or exists (
    select 1 from public.levels l
    where l.course_id = p_course and private.has_level_access(l.id)
  );
$$;
revoke execute on function private.has_course_access(uuid) from public, anon;
grant execute on function private.has_course_access(uuid) to authenticated, service_role;

-- El temario de lo comprado, aunque ya no esté a la venta.
create policy "ver lo comprado" on public.courses for select to authenticated
  using (private.has_course_access(id));
create policy "ver lo comprado" on public.levels for select to authenticated
  using (private.has_level_access(id));
create policy "ver lo comprado" on public.modules for select to authenticated
  using (private.has_module_access(id));
create policy "ver lo comprado" on public.lessons for select to authenticated
  using (published and private.has_module_access(module_id));
