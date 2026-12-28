begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- 2 compró el curso, 3 el nivel, 4 el módulo A, 5 nada
insert into auth.users (id, email)
  select ('00000000-0000-0000-0000-00000000000' || n)::uuid, n || '@test.local' from generate_series(2, 5) n;
insert into public.courses (id, slug, title, published) values
  ('10000000-0000-0000-0000-000000000001', 'curso', 'Curso', true);
insert into public.levels (id, course_id, title, published) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Nivel', true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'Nivel borrador', false);
insert into public.modules (id, level_id, title, published) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'A', true),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'B borrador', false),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', 'C', true);
insert into public.lessons (module_id, title, published) values
  ('30000000-0000-0000-0000-000000000001', 'Clase A', true),
  ('30000000-0000-0000-0000-000000000001', 'Clase borrador', false),
  ('30000000-0000-0000-0000-000000000002', 'Clase B', true),
  ('30000000-0000-0000-0000-000000000003', 'Clase C', true);
insert into public.lesson_contents (lesson_id, body) select id, title from public.lessons;
insert into public.access_grants (user_id, course_id, level_id, module_id) values
  ('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', null, null),
  ('00000000-0000-0000-0000-000000000003', null, '20000000-0000-0000-0000-000000000001', null),
  ('00000000-0000-0000-0000-000000000004', null, null, '30000000-0000-0000-0000-000000000001');

create schema tests;
-- Lo que ve cada quien: cursos, niveles, módulos, clases y contenido.
create function tests.sees(n int) returns text language plpgsql as $$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n)::text, true), set_config('role', 'authenticated', true);
  select concat_ws('|', (select string_agg(title, ',' order by title) from public.courses),
    (select string_agg(title, ',' order by title) from public.levels),
    (select string_agg(title, ',' order by title) from public.modules),
    (select string_agg(title, ',' order by title) from public.lessons),
    (select string_agg(body, ',' order by body) from public.lesson_contents)) into v;
  perform set_config('role', 'postgres', true);
  return v;
end $$;

select is(tests.sees(n), 'Curso|Nivel|A|Clase A|Clase A', 'publicado: ve lo suyo y ningún borrador, ' || n)
  from generate_series(2, 4) n;
select is(tests.sees(5), 'Curso|Nivel|A|Clase A', 'sin pagar, solo el temario');

update public.courses set published = false;
select is(tests.sees(n), 'Curso|Nivel|A|Clase A|Clase A', 'curso oculto: quien pagó lo conserva, ' || n)
  from generate_series(2, 4) n;
select is(tests.sees(5), '', 'curso oculto: quien no pagó no lo ve');

update public.courses set published = true;
update public.levels set published = false;
select is(tests.sees(2), 'Curso', 'ocultar un nivel lo cierra a quien compró el curso');
select is(tests.sees(3), 'Curso|Nivel|A|Clase A|Clase A', 'pero no a quien compró ese nivel');
select is(tests.sees(4), 'Curso|Nivel|A|Clase A|Clase A', 'ni a quien compró un módulo suyo');

update public.levels set published = true where title = 'Nivel';
update public.modules set published = false where title = 'A';
select is(tests.sees(3), 'Curso|Nivel', 'ocultar un módulo lo cierra a quien compró el nivel');
select is(tests.sees(4), 'Curso|Nivel|A|Clase A|Clase A', 'pero no a quien lo compró suelto');

update public.access_grants set starts_at = now() - interval '2 days', expires_at = now() - interval '1 day';
select is(tests.sees(4), 'Curso|Nivel', 'con el pago vencido, lo oculto deja de verse');

select * from finish();
rollback;
