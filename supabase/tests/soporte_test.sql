begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- 1 admin sin clave, 2 alumna, 3 otra alumna, 4 soporte
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'admin@test.local', '{}'),
  ('00000000-0000-0000-0000-000000000002', 'alumna@test.local', '{"full_name":"Alumna"}'),
  ('00000000-0000-0000-0000-000000000003', 'otra@test.local', '{}'),
  ('00000000-0000-0000-0000-000000000004', 'soporte@test.local', '{}');
update public.profiles set role = 'admin' where email = 'admin@test.local';
update public.profiles set role = 'support' where email = 'soporte@test.local';

create schema tests;
create function tests.login(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n,
    'session_id', '90000000-0000-0000-0000-00000000000' || n)::text, true),
    set_config('role', 'authenticated', true);
$$;
create function tests.ticket() returns uuid language sql security definer as $$
  select id from public.support_tickets order by number limit 1;
$$;
grant usage on schema tests to anon, authenticated;
grant execute on all functions in schema tests to anon, authenticated;

select public.record_app_error('huella', 'fallo', '/cursos', 'render', '123');
select public.record_app_error('huella', 'fallo', '/cursos', 'render', '123');
select is((select occurrences from public.app_errors), 2, 'el mismo error se agrupa');

select set_config('role', 'anon', true);
select throws_ok('select * from public.support_tickets', '42501', null, 'anon no lee incidencias');
select throws_ok('select * from public.app_errors', '42501', null, 'anon no lee errores');
reset role;

-- Alumna
select tests.login(2);
select lives_ok($$insert into public.support_tickets (category, subject, description)
  values ('classes', 'No carga el vídeo', 'Se queda en negro')$$, 'una alumna avisa de un problema');
select is((select contact_name || '|' || contact_email from public.support_tickets), 'Alumna|alumna@test.local',
  'se copian su nombre y su correo');
select throws_ok($$insert into public.support_tickets (subject, description, reporter_id)
  values ('Ajena', 'x', '00000000-0000-0000-0000-000000000003')$$, '42501', null, 'no avisa en nombre de otra');
select throws_ok($$insert into public.support_tickets (subject, description, priority)
  values ('Urgente', 'x', 'high')$$, '42501', null, 'no elige la prioridad');
select lives_ok($$insert into public.support_messages (ticket_id, body) values (tests.ticket(), 'Más datos')$$,
  'responde en la suya');
select throws_ok($$insert into public.support_messages (ticket_id, body, internal)
  values (tests.ticket(), 'x', true)$$, '42501', null, 'no escribe notas internas');
select throws_ok($$insert into public.support_messages (ticket_id, body, from_support)
  values (tests.ticket(), 'x', true)$$, '42501', null, 'no se hace pasar por soporte');
update public.support_tickets set status = 'resolved';
select is((select status::text from public.support_tickets), 'open', 'no cambia el estado');
select is((select count(*)::int from public.app_errors), 0, 'no ve los errores');
select throws_ok($$select public.record_app_error('a', 'b', 'c', 'd')$$, '42501', null, 'no registra errores');
reset role;

-- Otra alumna
select tests.login(3);
select is((select count(*)::int from public.support_tickets), 0, 'no ve incidencias ajenas');
select is((select count(*)::int from public.support_messages), 0, 'ni sus mensajes');
select throws_ok($$insert into public.support_messages (ticket_id, body) values (tests.ticket(), 'x')$$,
  '42501', null, 'ni responde en ellas');
select lives_ok($$insert into public.support_tickets (subject, description)
  select 'Aviso ' || n, 'x' from generate_series(1, 10) n$$, 'hasta 10 avisos al día');
select throws_ok($$insert into public.support_tickets (subject, description) values ('Uno más', 'x')$$,
  'P0001', null, 'el undécimo se rechaza');
reset role;

-- Sin clave no hay soporte, ni para administración
select tests.login(1);
select is((select count(*)::int from public.support_tickets), 0, 'admin sin clave no ve incidencias');
reset role;
select tests.login(4);
select is((select count(*)::int from public.support_tickets), 0, 'soporte sin clave no ve incidencias');
select is((select count(*)::int from public.app_errors), 0, 'ni errores');
reset role;

-- Soporte con clave
select is(public.register_support_attempt('00000000-0000-0000-0000-000000000004',
  '90000000-0000-0000-0000-000000000004', true), 'ok', 'cuenta y clave abren soporte');
select tests.login(4);
select is((select count(*)::int from public.support_tickets), 11, 'soporte ve todas');
select is((select count(*)::int from public.profiles), 1, 'pero no las cuentas');
select lives_ok($$insert into public.support_messages (ticket_id, body, internal)
  values (tests.ticket(), 'Revisar el archivo', true), (tests.ticket(), 'Ya está arreglado', false)$$, 'soporte responde y anota');
update public.support_tickets set status = 'resolved', priority = 'high' where id = tests.ticket();
select is((select status || '|' || priority from public.support_tickets where id = tests.ticket()), 'resolved|high',
  'soporte cambia estado y prioridad');
select throws_ok($$update public.support_tickets set description = 'x'$$, '42501', null, 'no reescribe lo que contó la alumna');
update public.app_errors set resolved_at = now();
select isnt((select resolved_at from public.app_errors), null, 'soporte marca un error como resuelto');
reset role;
select public.record_app_error('huella', 'fallo', '/cursos', 'render');
select is((select resolved_at from public.app_errors), null, 'si el error vuelve, deja de estar resuelto');

select tests.login(2);
select results_eq('select body from public.support_messages where from_support', array['Ya está arreglado'],
  'la alumna ve la respuesta y no la nota interna');
select lives_ok($$insert into public.support_messages (ticket_id, body) values (tests.ticket(), 'Sigue igual')$$,
  'responde tras resolverse');
select is((select status::text from public.support_tickets), 'open', 'y la incidencia se reabre');
reset role;

select * from finish();
rollback;
