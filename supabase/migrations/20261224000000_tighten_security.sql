-- =============================================================================
-- Makes the permissions independent of the project's "expose new tables" setting.
--
-- Hosted projects can grant API users full access to every new table automatically. The first
-- migration only added grants, so on such a project a signed-in user could change their own role.
-- Here everything is revoked first, then granted back exactly.
-- =============================================================================
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- The same for anything a later migration creates. (Postgres always lets everyone run new
-- functions, so those still need their own `revoke ... from public`; a test checks.)
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- No grants at all: admin_allowlist. Signed-out visitors (anon): nothing.
grant select on public.profiles to authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated; -- never `role`
grant execute on function public.current_user_role(), public.is_admin(),
  public.set_user_role(uuid, public.app_role) to authenticated;

-- -----------------------------------------------------------------------------
-- A limit on how many files one person can store. SECURITY DEFINER so the count can't be skewed
-- by what the caller may see.
-- -----------------------------------------------------------------------------
create function public.has_storage_room(p_bucket text, p_max_files integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) < p_max_files from storage.objects o
   where o.bucket_id = p_bucket
     and (storage.foldername(o.name))[1] = (select auth.uid())::text;
$$;
revoke execute on function public.has_storage_room(text, integer) from public, anon;
grant execute on function public.has_storage_room(text, integer) to authenticated;

drop policy "user-files: upload to own folder" on storage.objects;
create policy "user-files: upload to own folder"
on storage.objects for insert to authenticated
with check (bucket_id = 'user-files'
            and (storage.foldername(name))[1] = (select auth.uid())::text
            and public.has_storage_room('user-files', 20));
