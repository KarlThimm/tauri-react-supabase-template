# Notes for AI coding assistants

- Stack and commands: see README.md. Run `npm run check` and `npm run db:test` before finishing.
- Security model: docs/security.md. Authorization lives in Postgres RLS, never only in React.
- Schema changes go in a new file under `supabase/migrations/` (never edit an applied migration),
  then `npm run db:reset && npm run db:types && npm run db:test`.
- Every new table needs: RLS enabled, explicit GRANTs (auto-expose is off), per-operation
  policies, and pgTAP tests for both allowed and denied cases.
- Never put a secret / service_role key in a `VITE_*` variable or in any committed file.
- UI: HeroUI v3 (compound components like `Card.Header`, `onPress` not `onClick`, no provider)
  with Tailwind 4. Data access: supabase-js + TanStack Query hooks in `src/features/<feature>/api.ts`.
- No `dangerouslySetInnerHTML`. Keep Tauri capabilities minimal.
