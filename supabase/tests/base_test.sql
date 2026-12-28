begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- Cuentas: 1 admin, 2 alumna con acceso, 3 cliente sin acceso, 4 soporte
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'admin@test.local', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-000000000002', 'alumna@test.local', '{"full_name":"Alumna","role":"admin"}'),
  ('00000000-0000-0000-0000-000000000003', 'cliente@test.local', '{}'),
  ('00000000-0000-0000-0000-000000000004', 'soporte@test.local', '{}');
select is((select count(*)::int from public.profiles where role = 'client'), 4,
  'el registro siempre crea clientes, aunque los datos pidan otro rol');
update public.profiles set role = 'admin' where email = 'admin@test.local';
update public.profiles set role = 'support' where email = 'soporte@test.local';

insert into public.courses (id, slug, title, published) values
  ('10000000-0000-0000-0000-000000000001', 'manicura', 'Manicura', true),
  ('10000000-0000-0000-0000-000000000002', 'oculto', 'Oculto', false);
insert into public.levels (id, course_id, title, published) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Nivel 1', true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'Nivel oculto', true);
insert into public.modules (id, level_id, title, published) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Módulo A', true),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Módulo B', true),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', 'Módulo oculto', true);
insert into public.lessons (id, module_id, title, published) values
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'Clase A', true),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', 'Clase B', true);
insert into public.lesson_contents (lesson_id, body) values
  ('40000000-0000-0000-0000-000000000001', 'contenido A'),
  ('40000000-0000-0000-0000-000000000002', 'contenido B');
insert into public.practices (id, level_id, title, published) values
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Práctica 1', true);
insert into public.access_grants (user_id, module_id) values
  ('00000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001');
insert into public.lesson_guides (lesson_id, title, storage_path) values
  ('40000000-0000-0000-0000-000000000001', 'Guía A', '40000000-0000-0000-0000-000000000001/guia.pdf');
insert into storage.objects (bucket_id, name) values
  ('lesson-guides', '40000000-0000-0000-0000-000000000001/guia.pdf');

create schema tests;
create function tests.login(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n,
    'session_id', '90000000-0000-0000-0000-00000000000' || n)::text, true),
    set_config('role', 'authenticated', true);
$$;
grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema pg_temp to anon, authenticated;

select is((select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'todas las tablas públicas llevan RLS');

-- Visitante sin cuenta
select set_config('role', 'anon', true);
select results_eq('select slug from public.courses', array['manicura'], 'anon ve solo lo publicado');
select is((select count(*)::int from public.modules), 2, 'ocultar un curso oculta sus módulos');
select is((select count(*)::int from public.lessons), 2, 'anon ve el temario');
select throws_ok('select * from public.lesson_contents', '42501', null, 'anon no lee contenido de pago');
select throws_ok('select * from public.profiles', '42501', null, 'anon no lee cuentas');
select throws_ok('select * from public.payments', '42501', null, 'anon no lee pagos');
select throws_ok($$insert into public.courses (slug, title) values ('x', 'x')$$, '42501', null, 'anon no crea cursos');
reset role;

-- Cliente sin acceso
select tests.login(3);
select is((select count(*)::int from public.lesson_contents), 0, 'sin pago no hay contenido');
select is((select count(*)::int from public.profiles), 1, 'cada quien ve solo su cuenta');
select is((select count(*)::int from storage.objects), 0, 'sin pago no hay archivos');
select throws_ok($$update public.profiles set role = 'admin'$$, '42501', null, 'nadie se cambia el rol');
select throws_ok($$select public.set_user_role(auth.uid(), 'admin')$$, '42501', null, 'ni por la función');
select throws_ok($$insert into public.access_grants (user_id, course_id)
  values (auth.uid(), '10000000-0000-0000-0000-000000000001')$$, '42501', null, 'nadie se da acceso');
select throws_ok($$insert into public.payments (customer_email, description, amount_cents) values ('a','b',1)$$,
  '42501', null, 'nadie se crea pagos');
select throws_ok($$insert into public.lesson_progress (user_id, lesson_id)
  values (auth.uid(), '40000000-0000-0000-0000-000000000001')$$, '42501', null, 'no marca clases sin acceso');
select throws_ok($$select public.register_support_attempt(auth.uid(), gen_random_uuid(), true)$$,
  '42501', null, 'el desbloqueo de soporte solo lo hace el servidor');
select is((select count(*)::int from public.level_status('20000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002')), 0, 'no consulta el estado de otra persona');
reset role;

-- Alumna con un módulo pagado
select tests.login(2);
select results_eq('select body from public.lesson_contents', array['contenido A'], 've solo el módulo pagado');
select is((select count(*)::int from storage.objects), 0, 'el original de la guía no se baja directamente');
select is((select count(*)::int from public.lesson_guides), 1, 've la guía de su módulo');
select lives_ok($$insert into public.lesson_progress (user_id, lesson_id)
  values (auth.uid(), '40000000-0000-0000-0000-000000000001')$$, 'marca su clase');
select throws_ok($$insert into public.practice_submissions (practice_id, user_id)
  values ('50000000-0000-0000-0000-000000000001', auth.uid())$$, '42501', null,
  'no entrega sin completar el nivel');
reset role;

update public.access_grants set starts_at = now() - interval '2 days', expires_at = now() - interval '1 day';
select tests.login(2);
select is((select count(*)::int from public.lesson_contents), 0, 'con el pago vencido se bloquea');
reset role;
update public.access_grants set expires_at = null, revoked_at = now();
select tests.login(2);
select is((select count(*)::int from public.lesson_contents), 0, 'revocado se bloquea');
reset role;

insert into public.access_grants (user_id, level_id) values
  ('00000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001');
select tests.login(2);
select is((select count(*)::int from public.lesson_contents), 2, 'pagar el nivel abre todos sus módulos');
insert into public.lesson_progress (user_id, lesson_id) values (auth.uid(), '40000000-0000-0000-0000-000000000002');
select throws_ok($$insert into public.practice_submissions (practice_id, user_id, status)
  values ('50000000-0000-0000-0000-000000000001', auth.uid(), 'approved')$$, '42501', null, 'no se aprueba sola');
select lives_ok($$insert into public.practice_submissions (id, practice_id, user_id)
  values ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', auth.uid())$$,
  'entrega con el nivel completado');
select throws_ok($$insert into public.practice_submissions (practice_id, user_id)
  values ('50000000-0000-0000-0000-000000000001', auth.uid())$$, '23505', null, 'no duplica una entrega abierta');
select lives_ok($$insert into public.submission_files (submission_id, storage_path)
  values ('60000000-0000-0000-0000-000000000001', auth.uid() || '/p/foto.jpg')$$, 'adjunta su archivo');
select throws_ok($$insert into public.submission_files (submission_id, storage_path)
  values ('60000000-0000-0000-0000-000000000001', 'otra/p/foto.jpg')$$, '42501', null, 'no adjunta rutas ajenas');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('practice-files',
  auth.uid() || '/50000000-0000-0000-0000-000000000001/foto.jpg')$$, 'sube a su carpeta');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('practice-files',
  '00000000-0000-0000-0000-000000000003/50000000-0000-0000-0000-000000000001/foto.jpg')$$, '42501', null,
  'no sube a otra carpeta');
update public.practice_submissions set status = 'approved';
select is((select status::text from public.practice_submissions), 'submitted', 'no valora su entrega');
reset role;

-- Administración
select tests.login(1);
select is((select count(*)::int from public.profiles), 4, 'admin ve todas las cuentas');
select is((select count(*)::int from public.courses), 2, 'admin ve lo no publicado');
select throws_ok($$insert into public.certificates (user_id, level_id, student_name, title)
  values ('00000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'A', 'Nivel 1')$$,
  '23514', null, 'no hay certificado sin prácticas aprobadas');
update public.practice_submissions set status = 'approved', score = 90;
select is((select reviewed_by from public.practice_submissions), auth.uid(), 'queda quién valoró');
reset role;
select tests.login(2);
select throws_ok($$insert into public.certificates (user_id, level_id, student_name, title)
  values (auth.uid(), '20000000-0000-0000-0000-000000000001', 'x', 'x')$$, '42501', null, 'no se emite certificados ni con todo aprobado');
reset role;
select tests.login(1);
select lives_ok($$insert into public.certificates (user_id, level_id, student_name, title)
  values ('00000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'A', 'Nivel 1')$$,
  'emite certificado de nivel');
select lives_ok($$insert into public.certificates (user_id, course_id, student_name, title)
  values ('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'A', 'Manicura')$$,
  'emite certificado de curso');
select throws_ok($$select public.set_user_role(auth.uid(), 'client')$$, '23514', null, 'no quita la última cuenta admin');
select lives_ok($$select public.set_user_role('00000000-0000-0000-0000-000000000003', 'admin')$$, 'nombra otra admin');
select lives_ok($$delete from public.courses where slug = 'oculto'$$, 'elimina contenido');
select is(public.support_unlocked(), false, 'admin sin clave no entra en soporte');
reset role;

-- Soporte
select is(public.register_support_attempt('00000000-0000-0000-0000-000000000002',
  '90000000-0000-0000-0000-000000000002', true), 'denied', 'la clave no basta sin cuenta autorizada');
select tests.login(4);
select is(public.support_unlocked(), false, 'la cuenta no basta sin clave');
reset role;
select is(public.register_support_attempt('00000000-0000-0000-0000-000000000004',
  '90000000-0000-0000-0000-000000000004', true), 'ok', 'cuenta y clave desbloquean');
select tests.login(4);
select is(public.support_unlocked(), true, 'soporte desbloqueado');
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000004","session_id":"90000000-0000-0000-0000-000000000009"}', true);
select is(public.support_unlocked(), false, 'otra sesión sigue bloqueada');
reset role;
select public.register_support_attempt('00000000-0000-0000-0000-000000000004', gen_random_uuid(), false) from generate_series(1, 5);
select is(public.register_support_attempt('00000000-0000-0000-0000-000000000004', gen_random_uuid(), true),
  'locked', 'tras 5 fallos ni la clave buena abre');

select * from finish();
rollback;
