-- Guards the whole permission surface: if a migration opens anything new, this fails until the
-- lists below are updated on purpose. Run with `npm run db:test`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Every table and column permission that API users hold.
create temp view api_grants as
  select r.rolname as who, c.relname || ': ' || lower(a.privilege_type) as what
    from pg_class c cross join lateral aclexplode(c.relacl) a
    join pg_roles r on r.oid = a.grantee
   where c.relnamespace = 'public'::regnamespace and r.rolname in ('anon', 'authenticated')
  union
  select r.rolname, c.relname || '.' || t.attname || ': ' || lower(a.privilege_type)
    from pg_attribute t join pg_class c on c.oid = t.attrelid
    cross join lateral aclexplode(t.attacl) a
    join pg_roles r on r.oid = a.grantee
   where c.relnamespace = 'public'::regnamespace and r.rolname in ('anon', 'authenticated');

select is_empty($$ select what from api_grants where who = 'anon' $$, 'signed-out visitors have no table access');
select set_eq($$ select what from api_grants where who = 'authenticated' $$, array[
  'profiles: select', 'profiles.display_name: update', 'profiles.avatar_path: update'
], 'signed-in people have exactly the expected table access');

select is_empty($$ select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
  and has_function_privilege('anon', p.oid, 'execute') $$, 'signed-out visitors can run no functions');
select set_eq($$ select p.proname::text from pg_proc p where p.pronamespace = 'public'::regnamespace
  and has_function_privilege('authenticated', p.oid, 'execute') $$, array[
  'current_user_role', 'is_admin', 'set_user_role', 'has_storage_room'
], 'signed-in people can run exactly the expected functions');
select is_empty($$ select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
  and p.prosecdef and not coalesce(p.proconfig, '{}') @> array['search_path=""'] $$,
  'every SECURITY DEFINER function pins its search_path');
select is_empty($$ select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace
  and c.relkind in ('v', 'm') $$, 'no views (they skip row security unless made with security_invoker)');

create table public.made_later (id int);
select is_empty($$ select what from api_grants where what like 'made_later%' $$, 'a new table starts locked');

select set_eq($$ select id || ' ' || public || ' ' || file_size_limit from storage.buckets $$,
  array['user-files false 5242880'], 'the bucket is private and has a size limit');
select is_empty($$ select id from storage.buckets where allowed_mime_types is null
  or not allowed_mime_types <@ array['image/png', 'image/jpeg', 'image/webp', 'image/gif'] $$,
  'buckets take only ordinary images (no SVG or HTML, which can hold scripts)');

-- Storage limit and role changes ----------------------------------------------------------------
insert into auth.users (id, email) values ('22222222-2222-4222-8222-222222222222', 'rob@test.local');
insert into storage.objects (bucket_id, name)
  select 'user-files', '22222222-2222-4222-8222-222222222222/' || n || '.png' from generate_series(1, 19) n;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal1"}', true);
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('user-files', '22222222-2222-4222-8222-222222222222/20.png') $$,
  'a user can store 20 files');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('user-files', '22222222-2222-4222-8222-222222222222/21.png') $$,
  '42501', null, 'but not 21');
select throws_ok($$ update public.profiles set role = 'admin' where id = '22222222-2222-4222-8222-222222222222' $$,
  '42501', null, 'a user cannot make themselves an admin');

select * from finish();
rollback;
