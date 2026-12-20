-- Row Level Security tests. Run with `npm run db:test` (local stack must be running).
-- Each test runs in a transaction that is rolled back, so nothing persists.
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

-- ---------------------------------------------------------------------------
-- Fixtures (created as the superuser, before switching roles)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'alice@test.local'),
  ('22222222-2222-4222-8222-222222222222', 'bob@test.local'),
  ('33333333-3333-4333-8333-333333333333', 'root@test.local');

update public.profiles set role = 'admin' where id = '33333333-3333-4333-8333-333333333333';

insert into public.notes (id, owner_id, title, is_public) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'alice public', true),
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'alice private', false);

-- ---------------------------------------------------------------------------
-- 1. Every table in `public` has RLS enabled (guards against forgetting it).
-- ---------------------------------------------------------------------------
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'every public table has RLS enabled'
);

select ok((select count(*) from public.profiles where id in (
  '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')) = 2,
  'sign-up trigger created profiles');

-- ---------------------------------------------------------------------------
-- 2. Anonymous visitors
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select results_eq(
  $$ select title from public.notes where owner_id = '11111111-1111-4111-8111-111111111111' $$,
  $$ values ('alice public') $$,
  'anon sees only public notes');

select throws_ok(
  $$ select * from public.profiles $$, '42501', null,
  'anon cannot read profiles');

select throws_ok(
  $$ insert into public.notes (owner_id, title) values ('11111111-1111-4111-8111-111111111111', 'x') $$,
  '42501', null, 'anon cannot create notes');

-- ---------------------------------------------------------------------------
-- 3. Bob (regular user)
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

select is_empty(
  $$ select 1 from public.notes where id = 'aaaaaaaa-0000-4000-8000-000000000002' $$,
  'bob cannot read alice''s private note');

select throws_ok(
  $$ insert into public.notes (owner_id, title) values ('11111111-1111-4111-8111-111111111111', 'spoof') $$,
  '42501', null, 'bob cannot create a note owned by alice');

select lives_ok(
  $$ insert into public.notes (title) values ('bob note') $$,
  'bob can create his own note (owner defaults to him)');

update public.notes set title = 'hacked' where id = 'aaaaaaaa-0000-4000-8000-000000000001';
delete from public.notes where id = 'aaaaaaaa-0000-4000-8000-000000000001';
select results_eq(
  $$ select title from public.notes where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  $$ values ('alice public') $$,
  'bob cannot edit or delete alice''s public note');

select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '22222222-2222-4222-8222-222222222222' $$,
  '42501', null, 'bob cannot change his own role');

select throws_ok(
  $$ select public.set_user_role('22222222-2222-4222-8222-222222222222', 'admin') $$,
  '42501', null, 'bob cannot call set_user_role');

update public.profiles set display_name = 'not alice' where id = '11111111-1111-4111-8111-111111111111';
select lives_ok(
  $$ update public.profiles set display_name = 'Bobby' where id = '22222222-2222-4222-8222-222222222222' $$,
  'bob can rename himself');

select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id)
     values ('user-files', '11111111-1111-4111-8111-111111111111/x.png', '22222222-2222-4222-8222-222222222222') $$,
  '42501', null, 'bob cannot upload into alice''s storage folder');

-- ---------------------------------------------------------------------------
-- 4. Admin
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}', true);

select lives_ok(
  $$ select public.set_user_role('22222222-2222-4222-8222-222222222222', 'creator') $$,
  'admin can change roles');

select throws_ok(
  $$ select public.set_user_role('33333333-3333-4333-8333-333333333333', 'user') $$,
  '42501', null, 'admin cannot demote themselves');

-- ---------------------------------------------------------------------------
-- 5. Verify final state as superuser
-- ---------------------------------------------------------------------------
reset role;
select results_eq(
  $$ select display_name, role::text from public.profiles
     where id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')
     order by id $$,
  $$ values ('alice', 'user'), ('Bobby', 'creator') $$,
  'alice''s profile untouched by bob; bob renamed and promoted by admin');

select * from finish();
rollback;
