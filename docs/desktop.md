# Desktop app (Tauri)

The desktop app is the same React build inside a native window. It uses the operating system's
WebView (WebKit on macOS/Linux, WebView2 on Windows), so installers are small (a few MB).

## Develop

```bash
npm run desktop        # starts Vite + opens the native window with hot reload
```

First run compiles the Rust shell (a few minutes); later runs are fast.

## Build installers

```bash
npm run desktop:build  # uses .env.production.local for the Supabase URL/key
```

Output goes to `src-tauri/target/release/bundle/` (`.dmg`/`.app` on macOS, `.msi`/`.exe` on
Windows, `.deb`/`.AppImage`/`.rpm` on Linux). You can only build for the OS you're on; use
GitHub Actions with [tauri-action](https://github.com/tauri-apps/tauri-action) to build all
three (free for public repos).

## Before distributing to other people

- **Unique identifier:** change `identifier` in `src-tauri/tauri.conf.json` from
  `com.example.app` to something you own (e.g. `com.yourname.yourapp`).
- **Code signing** (otherwise users get "unidentified developer" / SmartScreen warnings):
  - macOS: Apple Developer Program ($99/year) → [Tauri macOS signing guide](https://v2.tauri.app/distribute/sign/macos/)
  - Windows: a code-signing certificate, or Azure Trusted Signing → [guide](https://v2.tauri.app/distribute/sign/windows/)
  - Unsigned builds are fine for testing and for friends who trust you.
- **Auto-updates** (optional): [Tauri updater plugin](https://v2.tauri.app/plugin/updater/).
  Updates must be signed with a key pair; keep the private key out of git (`*.key` is ignored)
  and store it as a CI secret.
- **CSP:** replace `https://*.supabase.co` with your exact project URL in `tauri.conf.json`.

## Adding native features

Add a plugin only when you need it (e.g. `npm run tauri add fs`), then grant the narrowest
permissions in `src-tauri/capabilities/default.json`. See the desktop section of
[security.md](security.md).

## Mobile

Tauri 2 can also target iOS/Android, but this template doesn't. A native mobile app can be
a separate project (any language) that uses the same Supabase project: same auth, same data,
same RLS rules. Supabase has official Swift, Kotlin and Flutter clients.
