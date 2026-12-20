# Tauri + React + Supabase Template

A starter for apps that run **in the browser and as a desktop app** from one codebase, backed by
[Supabase](https://supabase.com) (Postgres, Auth, Storage). Everything runs **locally for free**;
nothing is connected to a cloud account until you choose to.

| Layer          | Tech                                                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| App shell      | [Tauri 2](https://v2.tauri.app) (desktop: macOS, Windows, Linux) + any browser                                                    |
| UI             | React 19, TypeScript (strict), Vite, Tailwind CSS 4, [HeroUI v3](https://heroui.com)                                              |
| Data fetching  | [supabase-js](https://supabase.com/docs/reference/javascript) with generated types + [TanStack Query](https://tanstack.com/query) |
| Database & API | Postgres with Row Level Security (RLS); the API is generated from the schema                                                      |
| Auth           | Supabase Auth (email + password; OAuth providers optional)                                                                        |
| File storage   | Supabase Storage (private bucket, per-user folders, signed URLs)                                                                  |
| Server code    | Optional [Edge Functions](https://supabase.com/docs/guides/functions) (TypeScript), only when you need them                       |
| Quality        | Vitest, Testing Library, pgTAP database tests, ESLint, Prettier, GitHub Actions, CodeQL, gitleaks, Dependabot                     |

There is no custom backend server to run or host. The browser/desktop app talks to Supabase
directly, and **Postgres security policies decide what each user can read and write**. Any
future client (e.g. a native mobile app) uses the same backend and the same rules.

## What's included

- Sign up / sign in / sign out, session persistence, protected routes
- Roles (`user`, `creator`, `admin`) stored in the database; users cannot change their own role
- Admin page to change other users' roles (enforced by the database, not just the UI)
- Example `notes` table: private by default, owners can publish, public notes readable signed-out
- Profile page with display name and avatar upload to private storage
- Database security tests (pgTAP) proving the rules above
- Hardened defaults: strict CSP for desktop and web, minimal Tauri permissions, secret-key guard,
  10+ character passwords, no tables exposed to the API without an explicit grant

## Quick start (local, free, no accounts)

Prerequisites: [Node.js 20+](https://nodejs.org), [Docker](https://www.docker.com/products/docker-desktop/),
and for the desktop app the [Rust + Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
npm install
npm run db:start      # local Supabase in Docker (first run downloads images)
npm run env:local     # writes .env.local with the LOCAL url + publishable key
npm run dev           # web app at http://localhost:1420
# or
npm run desktop       # same app in a native desktop window
```

Local users (created by `supabase/seed.sql`, local only, never pushed to a hosted project):

| Email               | Password      | Role  |
| ------------------- | ------------- | ----- |
| `admin@example.com` | `password123` | admin |
| `user@example.com`  | `password123` | user  |

Local tools: Supabase Studio at http://127.0.0.1:54323, test email inbox at http://127.0.0.1:54324.

## Scripts

| Command                           | What it does                                                    |
| --------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                     | Web dev server (port 1420)                                      |
| `npm run desktop`                 | Desktop app in dev mode (hot reload)                            |
| `npm run desktop:build`           | Build desktop installers into `src-tauri/target/release/bundle` |
| `npm run build`                   | Type-check and build the web app into `dist/`                   |
| `npm run db:start` / `db:stop`    | Start / stop local Supabase                                     |
| `npm run db:reset`                | Re-create the local DB from migrations + seed                   |
| `npm run db:new-migration <name>` | Create a new SQL migration file                                 |
| `npm run db:types`                | Regenerate `src/lib/database.types.ts` from the local schema    |
| `npm run db:test`                 | Run database security tests                                     |
| `npm run check`                   | Lint, type-check, format check, unit tests                      |

## Project layout

```
src/
  auth/           session context, route guard
  components/     shared UI (layout, error alert)
  features/       one folder per feature: notes/, profile/, admin/, auth/
  lib/            supabase client, env validation, generated DB types
src-tauri/        desktop shell (Rust): config, CSP, permissions, icons
supabase/
  config.jsonc    local Supabase settings (auth rules, storage bucket)
  migrations/     database schema + security policies (source of truth)
  seed.sql        local-only demo data
  tests/database/ pgTAP security tests
docs/             setup guides for everything that needs a real account
```

## Going further (manual steps, all with free tiers)

Nothing in this repo is connected to a real service. When you're ready:

1. [Create a hosted Supabase project](docs/supabase-cloud.md) and push the schema to it
2. [Deploy the web app](docs/deploy-web.md) (Cloudflare Pages, free)
3. [Build and distribute the desktop app](docs/desktop.md)
4. [Add Google / GitHub sign-in](docs/oauth.md) (optional)

Before real users touch it, read [docs/security.md](docs/security.md) and work through its checklist.
To add your own tables and screens, follow [docs/adding-a-feature.md](docs/adding-a-feature.md).

## Using this template

Click **Use this template** on GitHub (or clone), then:

1. Rename the app: `productName`, `identifier` and window `title` in `src-tauri/tauri.conf.json`,
   `name` in `package.json`, `project_id` in `supabase/config.jsonc`, and `<title>` in `index.html`.
   The `identifier` must be unique to you (reverse domain, e.g. `com.yourname.yourapp`).
2. Replace the icons: `npx tauri icon path/to/your-icon.png`
3. Replace or extend the `notes` example with your own tables.

## License

MIT
