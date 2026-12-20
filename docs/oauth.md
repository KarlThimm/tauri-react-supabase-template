# OAuth sign-in (Google, GitHub, …), optional

Email + password works out of the box. Social sign-in needs an OAuth app created in the
provider's console. These are free, but they're tied to your accounts, so they're not included in
the template.

## Web

1. Create an OAuth client with the provider:
   - Google: https://console.cloud.google.com → APIs & Services → Credentials → OAuth client ID (Web)
   - GitHub: Settings → Developer settings → OAuth Apps
2. Authorized redirect / callback URL:
   - Hosted: `https://<ref>.supabase.co/auth/v1/callback`
   - Local: `http://127.0.0.1:54321/auth/v1/callback`
3. Hosted project: Supabase dashboard → **Authentication → Sign In / Providers** → enable the
   provider and paste the client ID and secret.
4. Local stack: add to `supabase/config.jsonc` under `auth.external`, keeping the secret in an
   environment variable (never in the file):

   ```jsonc
   "google": {
     "enabled": true,
     "client_id": "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)",
     "secret": "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)",
     "skip_nonce_check": true
   }
   ```

   Put the values in `supabase/.env` (git-ignored) and restart with `npm run db:stop && npm run db:start`.

5. In the app:

   ```ts
   await supabase.auth.signInWithOAuth({
     provider: 'google',
     options: { redirectTo: window.location.origin },
   })
   ```

## Desktop

OAuth inside the Tauri window doesn't work well: Google blocks sign-in from embedded
WebViews, and the redirect can't return to a `tauri://` page. The standard approach:

1. Add the [deep-link plugin](https://v2.tauri.app/plugin/deep-linking/) and register a scheme
   such as `yourapp://auth/callback`; add that URL to Supabase's Redirect URLs.
2. Call `signInWithOAuth({ provider, options: { redirectTo: 'yourapp://auth/callback', skipBrowserRedirect: true } })`
   and open the returned `data.url` in the **system browser** (opener plugin).
3. When the deep link fires, pass the `code` query parameter to
   `supabase.auth.exchangeCodeForSession(code)`. The client uses PKCE, so the code is useless
   to anyone who intercepts it.

Email + password works in the desktop app without any of this.
