begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000002', 'alumna@test.local'),
  ('00000000-0000-0000-0000-000000000003', 'otra@test.local');
insert into public.courses (id, slug, title, published, monthly_price_cents) values
  ('10000000-0000-0000-0000-000000000001', 'curso', 'Curso', true, 2500);
insert into public.levels (id, course_id, title, published) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Nivel', true);
insert into public.modules (id, level_id, title, published) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Módulo', true);
insert into public.subscriptions (id, user_id, customer_email, description, course_id, amount_cents) values
  ('90000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'alumna@test.local', 'Curso',
   '10000000-0000-0000-0000-000000000001', 2500);

create schema tests;
create function tests.login(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n)::text, true),
    set_config('role', 'authenticated', true);
$$;
create function tests.open() returns boolean language plpgsql as $$
declare v boolean;
begin
  perform tests.login(2);
  v := public.can_access_module('30000000-0000-0000-0000-000000000001');
  reset role;
  return v;
end $$;
grant usage on schema tests to authenticated;

select tests.login(2);
select throws_ok($$select public.settle_invoice('90000000-0000-0000-0000-000000000001', 'in', 'pi', 1, now())$$,
  '42501', null, 'una alumna no confirma cuotas');
select throws_ok($$select public.fail_subscription('90000000-0000-0000-0000-000000000001')$$, '42501', null, 'ni las cancela aquí');
select throws_ok($$update public.subscriptions set status = 'active'$$, '42501', null, 'ni cambia su estado');
select is((select count(*)::int from public.subscriptions), 1, 've la suya');
reset role;
select tests.login(3);
select is((select count(*)::int from public.subscriptions), 0, 'nadie ve las de otra persona');
reset role;

select is(tests.open(), false, 'una cuota sin pagar no abre nada');
select public.settle_invoice('90000000-0000-0000-0000-000000000001', 'in_1', 'pi_1', 2500, now() + interval '1 month');
select public.settle_invoice('90000000-0000-0000-0000-000000000001', 'in_1', 'pi_1', 2500, now() + interval '1 month');
select public.sync_subscription('90000000-0000-0000-0000-000000000001', 'active', 'sub_1', 'cus_1', now() + interval '1 month', null);
select is((select count(*)::int from public.payments), 1, 'un aviso repetido no duplica el cobro');
select is(tests.open(), true, 'el primer mes abre el contenido');
select throws_ok($$delete from public.courses$$, '23001', null, 'no se borra un curso con cuotas en marcha');
select throws_ok($$delete from auth.users where email = 'alumna@test.local'$$, '23001', null, 'ni la cuenta que las paga');

select throws_ok($$update public.courses set published = false$$, '23001', null, 'ni se oculta');
insert into public.courses (id, slug, title, published) values
  ('10000000-0000-0000-0000-000000000002', 'otro', 'Otro', true);
insert into public.levels (id, course_id, title, published) values
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'Otro nivel', true);
insert into public.modules (id, level_id, title, published) values
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'Otro módulo', true);
insert into public.subscriptions (user_id, customer_email, description, module_id, amount_cents, status) values
  ('00000000-0000-0000-0000-000000000003', 'otra@test.local', 'Otro módulo', '30000000-0000-0000-0000-000000000002', 900, 'active');
select throws_ok($$update public.courses set published = false where slug = 'otro'$$, '23001', null,
  'no se oculta un curso si la cuota es de uno de sus módulos');
update public.subscriptions set status = 'cancelled' where amount_cents = 900;
select lives_ok($$update public.courses set published = false where slug = 'otro'$$, 'sin cuotas en marcha, sí');

update public.access_grants set starts_at = now() - interval '2 months', expires_at = now() - interval '1 hour';
select is(tests.open(), false, 'si no se paga el mes siguiente, se cierra');
select public.settle_invoice('90000000-0000-0000-0000-000000000001', 'in_2', 'pi_2', 2500, now() + interval '1 month');
select is(tests.open(), true, 'al pagarlo se vuelve a abrir');
select is((select count(*)::int from public.access_grants), 1, 'con el mismo acceso');

update public.payments set paid_at = now() - interval '1 month' where stripe_invoice_id = 'in_1';
select public.refund_payment('pi_1');
select is(tests.open(), true, 'devolver un mes anterior no cierra el actual');
select public.refund_payment('pi_2');
select is(tests.open(), false, 'devolver el último sí');
select public.settle_invoice('90000000-0000-0000-0000-000000000001', 'in_2', 'pi_2', 2500, now() + interval '1 month');
select is(tests.open(), false, 'y un aviso repetido no lo reabre');

select public.settle_invoice('90000000-0000-0000-0000-000000000001', 'in_3', 'pi_3', 2500, now() + interval '1 month');
select public.sync_subscription('90000000-0000-0000-0000-000000000001', 'cancelled', 'sub_1', 'cus_1', now() + interval '10 days', null);
select is((select expires_at from public.access_grants), now() + interval '10 days', 'al darse de baja conserva lo pagado, sin margen');
select lives_ok($$delete from public.courses$$, 'terminada la cuota, el curso se puede borrar');

select * from finish();
rollback;
