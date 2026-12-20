# Hosted Supabase project (free tier)

Local development needs none of this. Do it when you want the app online or shared.

**Cost:** the Free plan needs no credit card, so it cannot bill you. Limits: 2 active projects,
500 MB database, 1 GB file storage, 50K monthly active users. Free projects **pause after
7 days without activity**; restore them from the dashboard. Upgrading (Pro, from $25/month)
removes pausing and adds daily backups. Check current limits at https://supabase.com/pricing.

## 1. Create the project

1. Sign up at https://supabase.com (GitHub login works) and enable 2FA on your account.
2. **New project** → choose the Free plan, a region near your users, and a strong database
   password (save it in a password manager; you need it for `db push`).

## 2. Push the schema

```bash
npx supabase login                      # opens the browser once
npx supabase link --project-ref <ref>   # <ref> is in the project URL: supabase.com/dashboard/project/<ref>
npx supabase db push                    # applies supabase/migrations (NOT seed.sql)
```

`seed.sql` (the demo users) is never pushed, so the hosted project starts with no users.

## 3. Point the app at it

In the dashboard: **Project Settings → API Keys**. Copy the **Project URL** and the
**publishable** key (never the secret key) into `.env.production.local`:

```bash
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Vite uses `.env.production.local` for `npm run build` / `npm run desktop:build`, and
`.env.local` (your local stack) for `npm run dev`. Both are git-ignored.

## 4. Configure auth

**Authentication → URL Configuration**

- Site URL: your web URL (e.g. `https://your-app.pages.dev`)
- Redirect URLs: your web URL, plus `http://localhost:1420` if you want to sign in to the
  hosted project from local dev.

Then work through the go-live checklist in [security.md](security.md).

## 5. Create your admin

Sign up in the app, then run in **SQL Editor**:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@yourdomain.com');
```

## Day-to-day

- Write schema changes as migrations locally (`npm run db:new-migration add_x`), test with
  `npm run db:reset && npm run db:test`, then `npx supabase db push`.
- Don't make schema changes in the dashboard UI. If you do, capture them with `npx supabase db pull`.
