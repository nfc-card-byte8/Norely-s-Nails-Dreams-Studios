begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000002', 'alumna@test.local'),
  ('00000000-0000-0000-0000-000000000003', 'otra@test.local');
insert into public.courses (id, slug, title, published, price_cents) values
  ('10000000-0000-0000-0000-000000000001', 'curso', 'Curso', true, 10000);
insert into public.levels (id, course_id, title, published) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Nivel', true);
insert into public.modules (id, level_id, title, published) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Módulo', true);
insert into public.products (id, slug, name, price_cents, stock, published) values
  ('70000000-0000-0000-0000-000000000001', 'lima', 'Lima', 500, 5, true),
  ('70000000-0000-0000-0000-000000000002', 'esmalte', 'Esmalte', null, 5, true),
  ('70000000-0000-0000-0000-000000000003', 'oculto', 'Oculto', 500, 5, false);

create schema tests;
create function tests.login(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n)::text, true),
    set_config('role', 'authenticated', true);
$$;
grant usage on schema tests to authenticated;
create function tests.stock() returns int language sql as
  $$ select stock from public.products where slug = 'lima' $$;

-- Nadie llama a estas funciones desde el navegador
select tests.login(2);
select throws_ok($$select public.settle_payment(gen_random_uuid(), 'x', 1)$$, '42501', null, 'una alumna no confirma pagos');
select throws_ok($$select public.create_order(auth.uid(), '[]')$$, '42501', null, 'ni crea pedidos');
select throws_ok($$select public.fail_payment(gen_random_uuid())$$, '42501', null, 'ni los cancela');
select throws_ok($$select public.refund_payment('x')$$, '42501', null, 'ni los devuelve');
reset role;

-- Curso
insert into public.payments (id, user_id, customer_email, description, course_id, amount_cents) values
  ('80000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'alumna@test.local', 'Curso',
   '10000000-0000-0000-0000-000000000001', 10000);
select tests.login(2);
select is(public.can_access_module('30000000-0000-0000-0000-000000000001'), false, 'un pago pendiente no abre nada');
reset role;
select public.settle_payment('80000000-0000-0000-0000-000000000001', 'pi_1', 10000);
select public.settle_payment('80000000-0000-0000-0000-000000000001', 'pi_1', 10000);
select is((select count(*)::int from public.access_grants), 1, 'confirmar dos veces da un solo acceso');
select tests.login(2);
select is(public.can_access_module('30000000-0000-0000-0000-000000000001'), true, 'pagar el curso abre sus módulos');
reset role;
select public.fail_payment('80000000-0000-0000-0000-000000000001');
select is((select status::text from public.payments where stripe_payment_intent_id = 'pi_1'), 'paid',
  'un aviso de caducidad tardío no deshace un pago');
select public.refund_payment('pi_1');
select tests.login(2);
select is(public.can_access_module('30000000-0000-0000-0000-000000000001'), false, 'la devolución cierra el contenido');
reset role;
select public.settle_payment('80000000-0000-0000-0000-000000000001', 'pi_1', 10000);
select is((select count(*)::int from public.access_grants where revoked_at is null), 0,
  'un aviso repetido no reabre lo devuelto');
select throws_ok($$select public.settle_payment(gen_random_uuid(), 'pi_x', 1)$$, 'P0001', null, 'un pago desconocido da error');

-- Pedidos
create temp table o as select * from public.create_order('00000000-0000-0000-0000-000000000002',
  '[{"product_id":"70000000-0000-0000-0000-000000000001","quantity":2},{"product_id":"70000000-0000-0000-0000-000000000001","quantity":1}]');
select is((select total_cents from public.orders), 1500, 'el total sale de los precios de la base de datos');
select is(tests.stock(), 2, 'aparta las unidades');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-000000000003',
  '[{"product_id":"70000000-0000-0000-0000-000000000001","quantity":3}]')$$, 'P0001', 'out_of_stock', 'no vende lo que no hay');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-000000000003',
  '[{"product_id":"70000000-0000-0000-0000-000000000001","quantity":-3}]')$$, 'P0001', 'out_of_stock', 'no admite cantidades negativas');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-000000000003',
  '[{"product_id":"70000000-0000-0000-0000-000000000002","quantity":1}]')$$, 'P0001', 'product_unavailable', 'no vende sin precio');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-000000000003',
  '[{"product_id":"70000000-0000-0000-0000-000000000003","quantity":1}]')$$, 'P0001', 'product_unavailable', 'no vende lo oculto');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-000000000003', '[]')$$, 'P0001', 'empty_order', 'no crea pedidos vacíos');
select is(tests.stock(), 2, 'un pedido rechazado no toca las unidades');

select public.fail_payment((select payment_id from o));
select public.fail_payment((select payment_id from o));
select is(tests.stock(), 5, 'cancelar devuelve las unidades una sola vez');
select is((select status::text from public.orders), 'cancelled', 'el pedido queda cancelado');
select public.settle_payment((select payment_id from o), 'pi_2', 1500, '{"name":"Ana"}');
select is((select status::text || (shipping ->> 'name') from public.orders), 'paidAna', 'si al final se cobró, el pedido se confirma');
select is(tests.stock(), 2, 'y vuelve a apartar las unidades');

select tests.login(2);
select is((select count(*)::int from public.orders), 1, 'ella ve su pedido');
reset role;
select tests.login(3);
select is((select count(*)::int from public.orders), 0, 'otra persona no ve el pedido');
select is((select count(*)::int from public.payments), 0, 'ni el pago');
reset role;

select public.refund_payment('pi_2');
select is((select status::text from public.orders), 'refunded', 'la devolución marca el pedido');

select * from finish();
rollback;
