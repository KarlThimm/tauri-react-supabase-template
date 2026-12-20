# Deploy the web app (Cloudflare Pages, free)

The web build is static files (`dist/`), so any static host works. Cloudflare Pages is used here
because its free plan has unlimited bandwidth and supports the `public/_headers` security
headers file. Netlify reads the same `_headers` format; Vercel needs the headers moved into
`vercel.json`.

## Prerequisite

A hosted Supabase project ([supabase-cloud.md](supabase-cloud.md)).

## Connect the repo

1. https://dash.cloudflare.com → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your repository.
3. Build settings:
   - Framework preset: **None**
   - Build command: `npx vite build`
   - Build output directory: `dist`
4. **Environment variables** (Production):
   - `NODE_VERSION` = `22`
   - `VITE_SUPABASE_URL` = `https://<ref>.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your publishable key (never the secret key)
5. **Save and Deploy**. Every push to `main` redeploys; pull requests get preview URLs.

Client-side routes (e.g. `/notes`) work on refresh because Pages serves `index.html` for unknown
paths when the project has no `404.html`.

## After the first deploy

- Add the Pages URL (and your custom domain, if any) to Supabase **Auth → URL Configuration**.
- Tighten `public/_headers`: replace `https://*.supabase.co` with `https://<ref>.supabase.co`.
- Check your headers at https://securityheaders.com.
