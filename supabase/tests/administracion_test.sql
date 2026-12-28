begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- 1 admin, 2 alumna
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', 'admin@test.local', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-000000000002', 'alumna@test.local', '{"full_name":"Lucía Muñoz"}');
update public.profiles set role = 'admin' where email = 'admin@test.local';

create schema tests;
create table tests.ids (name text primary key, id uuid);
create function tests.id(p_name text) returns uuid language sql as $$ select id from tests.ids where name = p_name $$;
create function tests.login(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('role', 'authenticated',
    'sub', '00000000-0000-0000-0000-00000000000' || n)::text, true),
    set_config('role', 'authenticated', true);
$$;
grant usage on schema tests to authenticated;
grant all on tests.ids to authenticated;
grant execute on all functions in schema tests to authenticated;

-- Crear
select tests.login(1);
insert into tests.ids values ('curso', public.create_content('course', 'Manicura básica'));
insert into tests.ids values ('curso2', public.create_content('course', 'Manicura Básica'));
insert into tests.ids values ('nivel', public.create_content('level', 'Nivel 1', tests.id('curso')));
insert into tests.ids values ('nivel2', public.create_content('level', 'Nivel 2', tests.id('curso')));
insert into tests.ids values ('nivel3', public.create_content('level', 'Nivel 3', tests.id('curso')));
insert into tests.ids values ('modulo', public.create_content('module', 'Módulo 1', tests.id('nivel')));
insert into tests.ids values ('clase', public.create_content('lesson', 'Higiene', tests.id('modulo')));
insert into tests.ids values ('practica', public.create_content('practice', 'Esmaltado', tests.id('nivel')));
insert into tests.ids values ('articulo', public.create_content('product', 'Lima de uñas'));
select results_eq('select slug from public.courses order by position', array['manicura-basica', 'manicura-basica-2'],
  'el slug sale del título y no se repite');
select is((select published from public.courses where id = tests.id('curso')), false, 'lo nuevo nace oculto');
select throws_ok($$select public.create_content('video', 'x', tests.id('clase'))$$, '22023', null,
  'un vídeo no se crea sin archivo');

-- Ordenar
select public.move_content('level', tests.id('nivel3'), -1);
select results_eq('select title from public.levels order by position', array['Nivel 1', 'Nivel 3', 'Nivel 2'], 'sube un puesto');
select public.move_content('level', tests.id('nivel'), -1);
select results_eq('select title from public.levels order by position', array['Nivel 1', 'Nivel 3', 'Nivel 2'], 'la primera no sube más');

-- Buscar
insert into public.lesson_guides (lesson_id, title, storage_path) values
  (tests.id('clase'), 'Guía de desinfección', tests.id('clase') || '/guia.pdf');
select is((select count(*)::int from public.search_content('MANICURA basica') where kind = 'course'), 2, 'busca sin tildes ni mayúsculas');
select results_eq($$select kind::text, id from public.search_content('desinfeccion')$$,
  $$select 'guide', tests.id('clase')$$, 'una guía lleva a su clase');
select is((select count(*)::int from public.search_content('lima unas')), 1, 'encuentra artículos por palabras sueltas');
select is((select count(*)::int from public.search_content('100%')), 0, 'el % no es un comodín');
select results_eq($$select email from public.search_profiles('munoz lucia')$$, array['alumna@test.local'], 'encuentra clientes');

-- Certificados
update public.courses set published = true where id = tests.id('curso');
update public.levels set published = true where id = tests.id('nivel');
update public.modules set published = true;
update public.lessons set published = true;
update public.practices set published = true;
insert into public.access_grants (user_id, level_id) values ('00000000-0000-0000-0000-000000000002', tests.id('nivel'));
select is((select has_access from public.search_profiles('lucia')), true, 'marca a quien tiene acceso vigente');
update public.access_grants set starts_at = now() - interval '2 days', expires_at = now() - interval '1 day';
select is((select has_access from public.search_profiles('lucia')), false, 'y no a quien se le ha vencido');
update public.access_grants set expires_at = null;
select tests.login(2);
insert into public.lesson_progress (user_id, lesson_id) values (auth.uid(), tests.id('clase'));
insert into public.practice_submissions (id, practice_id, user_id)
  values ('60000000-0000-0000-0000-000000000001', tests.id('practica'), auth.uid());
insert into public.submission_files (submission_id, storage_path)
  values ('60000000-0000-0000-0000-000000000001', auth.uid() || '/' || tests.id('practica') || '/foto.jpg');
select tests.login(1);
select is((select count(*)::int from public.certificate_candidates()), 0, 'sin aprobar no hay candidatas');
update public.practice_submissions set status = 'approved';
select results_eq('select title from public.certificate_candidates()', array['Manicura básica: Nivel 1'],
  'con la práctica aprobada, sí; y el curso de un solo nivel no se duplica');
select tests.login(2);
select is((select count(*)::int from public.certificate_candidates()), 0, 'una alumna no ve la lista');
select is((select count(*)::int from public.search_profiles('admin')), 0, 'ni encuentra otras cuentas');
select throws_ok($$select public.create_content('course', 'Falso')$$, '42501', null, 'ni crea cursos');
select throws_ok($$select public.delete_content('course', tests.id('curso'))$$, 'P0002', null, 'ni los elimina');
select public.move_content('level', tests.id('nivel'), 1);
select tests.login(1);
select results_eq('select title from public.levels order by position', array['Nivel 1', 'Nivel 3', 'Nivel 2'], 'ni los ordena');
insert into public.certificates (user_id, level_id, student_name, title)
  values ('00000000-0000-0000-0000-000000000002', tests.id('nivel'), 'Lucía Muñoz', 'Nivel 1');
select is((select count(*)::int from public.certificate_candidates()), 0, 'con certificado ya no es candidata');
update public.certificates set revoked_at = now();
select is((select count(*)::int from public.certificate_candidates()), 1, 'al anularlo vuelve a serlo');

-- Eliminar
select results_eq($$select lessons, students, submissions from public.content_impact('course', tests.id('curso'))$$,
  'values (1, 1, 1)', 'avisa de lo que se pierde');
select results_eq($$select lessons, students, submissions from public.content_impact('product', tests.id('articulo'))$$,
  'values (0, 0, 0)', 'un artículo no arrastra nada');
-- La alumna compró el nivel: ocultar su módulo o su clase le afecta desde fuera.
select results_eq($$select students, outer_students from public.content_impact('level', tests.id('nivel'))$$,
  'values (1, 0)', 'quien compró el nivel cuenta como suya');
select results_eq($$select students, outer_students from public.content_impact('module', tests.id('modulo'))$$,
  'values (0, 1)', 'y en su módulo, como compra que lo contiene');
select results_eq($$select students, outer_students from public.content_impact('lesson', tests.id('clase'))$$,
  'values (0, 1)', 'igual que en su clase');
select is(jsonb_array_length(public.delete_content('course', tests.id('curso'))), 2, 'devuelve la guía y la foto de la entrega');
select is((select count(*)::int from public.lessons), 0, 'elimina también lo que contiene');
select is((select count(*)::int from public.certificates), 1, 'el certificado emitido se conserva');

select * from finish();
rollback;
