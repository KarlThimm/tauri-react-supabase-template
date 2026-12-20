# Security model

## The one rule

**The database is the security boundary.** The app talks to Supabase directly with a
_publishable_ key that anyone can extract from the bundle. That's expected and safe **only
because every table is protected by Row Level Security (RLS)**. Hiding a button or a route in
React protects nothing; a policy in a migration does.

## Keys

| Key                                                | Where it may live                                       | Bypasses RLS? |
| -------------------------------------------------- | ------------------------------------------------------- | ------------- |
| Publishable (`sb_publishable_...`) / legacy `anon` | Frontend (`VITE_SUPABASE_PUBLISHABLE_KEY`)              | No            |
| Secret (`sb_secret_...`) / legacy `service_role`   | **Only** server-side: Edge Function secrets, CI secrets | **Yes**       |

- `src/lib/env.ts` refuses to start if a secret key is placed in the frontend variable.
- If a secret key is ever committed or shipped, **rotate it immediately** in the Supabase
  dashboard (Project Settings → API Keys). Deleting the commit is not enough.
- `.env*` files are git-ignored (except `.env.example`), and CI runs gitleaks on every push.

## What this template enforces

| Concern                       | How                                                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Tables exposed by accident    | `auto_expose_new_tables: false`: a new table has **no** API access until you `GRANT` it                                                       |
| Missing RLS                   | pgTAP test fails if any `public` table has RLS disabled                                                                                       |
| Privilege escalation          | `profiles.role` is not granted for UPDATE; only `set_user_role()` (admins only, cannot self-demote) changes it                                |
| Spoofing ownership            | `owner_id` defaults to `auth.uid()`, the insert policy checks it, and the column is not updatable                                             |
| Other users' files            | Storage policies limit each user to `user-files/<their user id>/...`; the bucket is private; reads use short-lived signed URLs                |
| Malicious uploads             | Bucket allows only PNG/JPEG/WebP/GIF up to 5 MB (enforced server-side)                                                                        |
| `SECURITY DEFINER` hijacking  | Every such function sets `search_path = ''` and uses schema-qualified names; `EXECUTE` revoked from `anon`                                    |
| XSS                           | React escapes output; ESLint bans `dangerouslySetInnerHTML` and `eval`; strict CSP on desktop (`tauri.conf.json`) and web (`public/_headers`) |
| Clickjacking                  | `frame-ancestors 'none'` + `X-Frame-Options: DENY` on the web build                                                                           |
| Desktop attack surface        | No Tauri plugins, only `core:default` permissions, no custom Rust commands, prototype freezing on                                             |
| Weak passwords                | Minimum 10 characters, letters + digits                                                                                                       |
| Data leaking between sessions | Query cache is cleared on sign-in and sign-out                                                                                                |
| Vulnerable dependencies       | Dependabot (npm, cargo, actions), `npm audit` in CI, CodeQL weekly + on PRs                                                                   |

## Writing new tables safely

Copy the `notes` block in `supabase/migrations/20260101000000_init.sql`:

1. `alter table ... enable row level security;`
2. `grant` only the operations (and for UPDATE, only the columns) clients need.
3. One policy per operation, scoped `to authenticated` (or `anon` on purpose), using
   `(select auth.uid())` for ownership.
4. Add pgTAP tests in `supabase/tests/database/` for "can" **and** "cannot" cases.
5. Never trust values from the client for ownership, roles, prices or status transitions;
   use column defaults, triggers, or a `SECURITY DEFINER` function that checks permissions.

## Go-live checklist (hosted project)

Do these in the Supabase dashboard when you create a real project
(see [supabase-cloud.md](supabase-cloud.md)):

- [ ] **Auth → Sign In / Providers → Email**: turn on **Confirm email**.
- [ ] **Auth → URL Configuration**: set Site URL to your real domain; list only your real redirect URLs.
- [ ] **Auth → Policies / Passwords**: minimum length ≥ 10, require letters + digits; enable
      leaked-password protection if your plan offers it.
- [ ] **Auth → Rate limits**: review the defaults; add CAPTCHA (Cloudflare Turnstile is free) if you get signup spam.
- [ ] **Auth → SMTP**: the built-in email sender is for testing only and heavily rate-limited;
      connect your own SMTP provider before launch (several have free tiers).
- [ ] **Advisors → Security Advisor**: zero warnings.
- [ ] **Database → Settings**: enforce SSL; restrict network access if you never connect directly.
- [ ] Replace `https://*.supabase.co` with your exact project URL in `public/_headers` and
      `src-tauri/tauri.conf.json` CSP.
- [ ] Enable **two-factor authentication** on your Supabase and GitHub accounts.
- [ ] In GitHub repo settings, enable **secret scanning + push protection** and **Dependabot alerts**.
- [ ] Make your first admin with SQL (Supabase SQL editor):
      `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@yourdomain.com');`

## Desktop specifics

- Keep `capabilities/default.json` minimal. Each plugin you add (filesystem, shell, HTTP) is
  reachable from the WebView; scope its permissions narrowly.
- Any `#[tauri::command]` you add can be called by any script running in the WebView:
  validate every argument and never pass input to a shell.
- Sign your release builds (see [desktop.md](desktop.md)) so users can verify they came from you.
- Sessions are stored in the WebView's `localStorage`, the same as in a browser. The CSP is
  what keeps injected scripts from reading them.

## Reporting a vulnerability

See [SECURITY.md](../SECURITY.md).
