begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000001', 'admin@test.local'),
  ('00000000-0000-0000-0000-000000000002', 'cliente@test.local');
update public.profiles set role = 'admin' where email = 'admin@test.local';

create function pg_temp.login(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n)::text, true),
    set_config('role', 'authenticated', true);
$$;

select set_config('role', 'service_role', true);
select ok(public.create_contact_request('Ana', 'ana@test.local', 'Precio'), 'el servidor guarda una consulta');
select ok(public.create_contact_request('Ana', 'ANA@test.local', 'Precio'), 'segunda consulta');
select ok(public.create_contact_request('Ana', 'ana@test.local', 'Precio'), 'tercera consulta');
select ok(not public.create_contact_request('Ana', 'Ana@test.local', 'Precio'), 'la cuarta en una hora se frena');
select ok(public.create_contact_request('Eva', 'eva@test.local', 'Precio'), 'otro correo sí puede');

select is((select count(*)::int from generate_series(1, 7) n
  where public.create_contact_request('Bot', 'bot' || n || '@test.local', 'x', p_origin => 'a')), 5,
  'cinco por conexión, aunque cambie el correo');
select ok(public.create_contact_request('Ana', 'ana2@test.local', 'x', p_origin => 'b'), 'otra conexión sí puede');

select set_config('role', 'anon', true);
select throws_ok('select * from public.contact_requests', '42501', null, 'anon no lee consultas');
select throws_ok($$insert into public.contact_requests (name, email, message) values ('Ana', 'a@b.c', 'x')$$,
  '42501', null, 'anon no escribe directamente');
select throws_ok($$select public.create_contact_request('Ana', 'a@b.c', 'x')$$,
  '42501', null, 'anon no llama a la función');

select set_config('role', 'postgres', true);
select pg_temp.login(2);
select is((select count(*)::int from public.contact_requests), 0, 'un cliente no ve consultas');

select set_config('role', 'postgres', true);
select pg_temp.login(1);
select is((select count(*)::int from public.contact_requests), 10, 'admin ve las consultas');
select lives_ok('update public.contact_requests set handled_at = now()', 'admin las marca como atendidas');
select throws_ok($$update public.contact_requests set message = 'otro'$$, '42501', null, 'nadie cambia el texto');
select lives_ok('delete from public.contact_requests', 'admin las borra');

select * from finish();
rollback;
