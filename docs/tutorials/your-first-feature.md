# Your first feature: comments on notes

In this tutorial you will add comments to notes, end to end: a table, the rules for who may read
and write it, tests that prove those rules, data hooks, and a screen. Every feature you build
on this template follows the same five steps.

Before you start, finish [Getting started](getting-started.md) and have `npm run db:start` running.

## 1. Create the table and its rules

```bash
npm run db:new-migration add_comments
```

This creates an empty file `supabase/migrations/<timestamp>_add_comments.sql`. Paste in:

```sql
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  note_id    uuid not null references public.notes (id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index comments_note_id_idx on public.comments (note_id);

-- 1. Turn on Row Level Security: with no policies, nobody can read or write anything.
alter table public.comments enable row level security;

-- 2. Grant only what the app needs. New tables have NO API access until you grant it.
grant select on public.comments to anon;
grant select, insert, delete on public.comments to authenticated;

-- 3. One policy per operation.
-- You can read a comment if you can read its note. The notes policies apply inside the
-- subquery, so private notes keep their comments private too.
create policy "comments: readable with their note"
on public.comments for select
to anon, authenticated
using (exists (select 1 from public.notes n where n.id = note_id));

create policy "comments: signed-in users comment on notes they can see"
on public.comments for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and exists (select 1 from public.notes n where n.id = note_id)
);

create policy "comments: authors and admins delete"
on public.comments for delete
to authenticated
using (author_id = (select auth.uid()) or public.is_admin());
```

Notice what is **not** there: no `update` grant, so comments cannot be edited; and `author_id`
defaults to the signed-in user, so nobody can post as someone else.

Apply it and regenerate the TypeScript types:

```bash
npm run db:reset    # rebuilds the local database from all migrations + seed data
npm run db:types    # updates src/lib/database.types.ts with the new table
```

## 2. Prove the rules with tests

Create `supabase/tests/database/comments.test.sql`:

```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

-- Fixtures, created before switching to a normal user.
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'alice@test.local'),
  ('22222222-2222-4222-8222-222222222222', 'bob@test.local');
insert into public.notes (id, owner_id, title, is_public) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'public', true),
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'private', false);
insert into public.comments (note_id, author_id, body) values
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'secret');

-- Act as Bob.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.comments (note_id, body)
     values ('aaaaaaaa-0000-4000-8000-000000000001', 'nice') $$,
  'bob can comment on a public note');

select throws_ok(
  $$ insert into public.comments (note_id, body)
     values ('aaaaaaaa-0000-4000-8000-000000000002', 'sneaky') $$,
  '42501', null, 'bob cannot comment on a private note');

select throws_ok(
  $$ insert into public.comments (note_id, author_id, body)
     values ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'fake') $$,
  '42501', null, 'bob cannot post as alice');

select is((select count(*)::int from public.comments where body = 'secret'), 0,
  'bob cannot read comments on a private note');

select throws_ok($$ update public.comments set body = 'edited' $$,
  '42501', null, 'comments cannot be edited');

select * from finish();
rollback;
```

Run all database tests:

```bash
npm run db:test
```

Every test should pass. Try breaking a rule on purpose, for example remove `and exists (...)`
from the insert policy, run `npm run db:reset && npm run db:test`, and watch the private-note test
fail. Then put it back.

## 3. Add data hooks

Create `src/features/comments/api.ts`. One hook per read, one per write; writes refresh the reads:

```ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase, type Tables } from '@/lib/supabase'

export type Comment = Tables<'comments'>

const key = (noteId: string) => ['comments', noteId] as const

export function useComments(noteId: string) {
  return useQuery({
    queryKey: key(noteId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('note_id', noteId)
        .order('created_at')
      if (error) throw error
      return data
    },
  })
}

export function useAddComment(noteId: string) {
  const qc = useQueryClient()
  return useMutation({
    // author_id is filled in by the database and checked by the policy.
    mutationFn: async (body: string) => {
      const { error } = await supabase.from('comments').insert({ note_id: noteId, body })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(noteId) }),
  })
}
```

## 4. Build the screen

Create `src/features/comments/Comments.tsx`:

```tsx
import { useState } from 'react'
import { Button, Form, Input, Label, TextField, Typography } from '@heroui/react'
import { useAuth } from '@/auth/auth-context'
import { ErrorAlert } from '@/components/ErrorAlert'
import { useAddComment, useComments } from './api'

export function Comments({ noteId }: { noteId: string }) {
  const { user } = useAuth()
  const comments = useComments(noteId)
  const add = useAddComment(noteId)
  const [body, setBody] = useState('')

  return (
    <div className="flex w-full flex-col gap-2">
      {comments.data?.map((c) => (
        // Plain text: React escapes it, so a comment can never inject HTML or scripts.
        <Typography.Paragraph key={c.id} size="sm">
          {c.body}
        </Typography.Paragraph>
      ))}
      {user && (
        <Form
          className="flex flex-row items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            add.mutate(body, { onSuccess: () => setBody('') })
          }}
        >
          <TextField value={body} onChange={setBody} maxLength={2000} className="grow">
            <Label>Comment</Label>
            <Input />
          </TextField>
          <Button type="submit" isDisabled={!body.trim() || add.isPending}>
            Post
          </Button>
        </Form>
      )}
      {add.error && <ErrorAlert error={add.error} />}
    </div>
  )
}
```

Show it under each public note: in `src/features/notes/PublicNotesPage.tsx`, pass
`actions={<Comments noteId={note.id} />}` to `NoteCard`.

Open **Explore** in the app, sign in, and post a comment.

## 5. Check and commit

```bash
npm run check       # lint, type-check, formatting, unit tests
npm run db:test     # database rules
git checkout -b feat/comments
git add -A && git commit -m "Add comments"
```

When you have a hosted project, `npx supabase db push` applies the new migration to it.

## What you learned

- A **migration** defines the table _and_ its security rules, in one reviewed file.
- **Grants** decide which operations exist at all; **policies** decide which rows.
- **pgTAP tests** prove both what is allowed and what is refused.
- The frontend only needs a query hook and a component; it never decides who may do what.

For code that must run on a server (secret API keys, payments, email), see
[Add server-side code](../how-to/add-server-side-code.md).
