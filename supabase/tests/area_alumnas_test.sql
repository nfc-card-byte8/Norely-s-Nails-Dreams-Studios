begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000002', 'alumna@test.local'),
  ('00000000-0000-0000-0000-000000000003', 'otra@test.local');
insert into public.courses (id, slug, title, published) values
  ('10000000-0000-0000-0000-000000000001', 'manicura', 'Manicura', true);
insert into public.levels (id, course_id, title, published) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Nivel 1', true);
insert into public.modules (id, level_id, title, published) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Módulo A', true),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Módulo oculto', false);
insert into public.lessons (id, module_id, title, published) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'Clase A', true);
insert into public.practices (id, level_id, title, published) values
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Práctica 1', true),
  ('50000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Práctica 2', true);
insert into public.access_grants (user_id, level_id) values
  ('00000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001');
insert into storage.objects (bucket_id, name) values
  ('practice-files', '00000000-0000-0000-0000-000000000002/50000000-0000-0000-0000-000000000001/a.jpg'),
  ('practice-files', '00000000-0000-0000-0000-000000000003/50000000-0000-0000-0000-000000000001/b.jpg');

create schema tests;
create function tests.login(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n)::text, true),
    set_config('role', 'authenticated', true);
$$;
create function tests.submit(p_owner int, p_file text) returns text language sql as $$
  select format('select public.submit_practice(%L, %L, array[%L])', '50000000-0000-0000-0000-000000000001', 'nota',
    '00000000-0000-0000-0000-00000000000' || p_owner || '/50000000-0000-0000-0000-000000000001/' || p_file);
$$;
grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

select set_config('role', 'anon', true);
select throws_ok('select public.accessible_modules()', '42501', null, 'anon no pregunta por módulos');
reset role;

select tests.login(3);
select is_empty('select public.accessible_modules()', 'sin pago no hay módulos abiertos');
select throws_ok(tests.submit(3, 'b.jpg'), '42501', null, 'sin pago no entrega');
reset role;

select tests.login(2);
select results_eq('select public.accessible_modules()',
  array['30000000-0000-0000-0000-000000000001'::uuid], 'abre los módulos publicados del nivel pagado');
select throws_ok(tests.submit(2, 'a.jpg'), '42501', null, 'no entrega con el nivel a medias');
insert into public.lesson_progress (user_id, lesson_id)
  values (auth.uid(), '40000000-0000-0000-0000-000000000001');
select throws_ok($$select public.submit_practice('50000000-0000-0000-0000-000000000001', '', '{}')$$,
  '23514', null, 'no entrega sin archivos');
select throws_ok(tests.submit(2, 'no-subido.jpg'), '23514', null, 'no entrega un archivo que no existe');
select throws_ok(tests.submit(3, 'b.jpg'), '23514', null, 'no entrega archivos de otra persona');
select is((select count(*)::int from public.practice_submissions), 0, 'un fallo no deja entregas a medias');
select lives_ok(tests.submit(2, 'a.jpg'), 'entrega con su archivo');
select is((select count(*)::int from public.submission_files), 1, 'queda el archivo');
select throws_ok(tests.submit(2, 'a.jpg'), '23505', null, 'no repite una entrega abierta');
reset role;

update public.access_grants set starts_at = now() - interval '2 days', expires_at = now() - interval '1 day';
select tests.login(2);
select is_empty('select public.accessible_modules()', 'con el pago vencido se cierran los módulos');
select results_eq('select title from public.practices', array['Práctica 1'],
  'con el pago vencido solo ve el enunciado de lo que entregó');
reset role;
select tests.login(3);
select is_empty('select title from public.practices', 'otra persona no ve ese enunciado');
reset role;

select * from finish();
rollback;
