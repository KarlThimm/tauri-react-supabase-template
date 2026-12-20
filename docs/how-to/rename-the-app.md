# Rename the app

Do this right after creating your repository from the template.

| What                    | Where                                                       | Example                         |
| ----------------------- | ----------------------------------------------------------- | ------------------------------- |
| Package name            | `package.json` → `name`                                     | `my-app`                        |
| Page title              | `index.html` → `<title>`                                    | `My App`                        |
| Header brand            | `src/components/Layout.tsx` (the `App` link text)           | `My App`                        |
| Welcome page            | `src/features/welcome/WelcomeContent.tsx`                   | replace with your own home page |
| Desktop name and window | `src-tauri/tauri.conf.json` → `productName`, window `title` | `My App`                        |
| Desktop identifier      | `src-tauri/tauri.conf.json` → `identifier`                  | `com.yourname.myapp`            |
| Rust package            | `src-tauri/Cargo.toml` → `name`, `description`, `authors`   | `my-app`                        |
| Local Supabase project  | `supabase/config.jsonc` → `project_id`                      | `my-app`                        |
| License holder          | `LICENSE`                                                   | your name                       |

The **identifier** must be unique to you, in reverse-domain form, and should never change after
you ship: operating systems use it to store the app's data and to recognize updates.

Changing `project_id` gives the local database a new name, so stop the old one first
(`npm run db:stop`), then `npm run db:start` and `npm run env:local`.

## Icons

Start from a square PNG, at least 1024×1024:

```bash
npx tauri icon path/to/icon.png
```

This writes every size to `src-tauri/icons/`. Replace `public/favicon.png` for the web.

## Remove the example feature

The `notes` table and screens are an example. When you're ready, delete
`src/features/notes/`, its routes in `src/App.tsx` and links in `src/components/Layout.tsx`, and
drop the table in a **new** migration (`npm run db:new-migration drop_notes`). Also remove the
notes tests from `supabase/tests/database/rls.test.sql` and the sample notes in
`supabase/seed.sql`.
