# Adding a feature

Example: a `comments` table on notes.

## 1. Migration (schema + security)

```bash
npm run db:new-migration add_comments
```

```sql
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  note_id    uuid not null references public.notes (id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.comments (note_id);

alter table public.comments enable row level security;

-- No grant = no API access (auto-expose is off). Grant only what's needed.
grant select, insert, delete on public.comments to authenticated;

-- Readable when you can read the note (RLS on notes applies inside the subquery).
create policy "comments: read if note is visible"
on public.comments for select to authenticated
using (exists (select 1 from public.notes n where n.id = note_id));

create policy "comments: authors create their own"
on public.comments for insert to authenticated
with check (author_id = (select auth.uid())
            and exists (select 1 from public.notes n where n.id = note_id));

create policy "comments: authors delete their own"
on public.comments for delete to authenticated
using (author_id = (select auth.uid()));
```

## 2. Apply, test, regenerate types

```bash
npm run db:reset     # re-applies all migrations + seed locally
npm run db:types     # updates src/lib/database.types.ts
```

Add cases to `supabase/tests/database/` (who **can** and who **cannot**), then `npm run db:test`.

## 3. Data hooks

Create `src/features/comments/api.ts` following `src/features/notes/api.ts`: one `useQuery` per
read, one `useMutation` per write, invalidate the related query key on success.

## 4. UI

Add components under `src/features/comments/`, and a route in `src/App.tsx` if it's a page.
Wrap signed-in pages in `<RequireAuth>` (UX only; the policies are the real protection).

## 5. Check and ship

```bash
npm run check
git checkout -b feat/comments && git commit -am "Add comments" && git push
# after merge: npx supabase db push   (hosted project)
```

## When you need server-side code

Use an [Edge Function](https://supabase.com/docs/guides/functions) for things the client must not
do itself: calling third-party APIs with secret keys, payments, sending email, admin tasks.

```bash
npx supabase functions new my-function
npx supabase functions serve          # local
npx supabase secrets set MY_API_KEY=… # hosted: secrets live in Supabase, never in git
npx supabase functions deploy my-function
```
