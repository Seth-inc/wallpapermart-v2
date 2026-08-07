# Launch Checklist

Manual pre-launch steps that need credentials or a deployed environment. Everything that can be verified from the repo (code, config, migrations, build) is already done and covered in [OPERATIONS.md](./OPERATIONS.md), [DEPLOYMENT.md](./DEPLOYMENT.md), and [ENV_VARS.md](./ENV_VARS.md).

## 1. Provision infrastructure

- [ ] **Database** — create the PostgreSQL instance (e.g. Vercel Marketplace, Neon, Supabase). Copy `DATABASE_URL`.
- [ ] **Run migrations** — `npm run db:migrate:node` against the production DB as a release step (also runs in the Docker entrypoint). Expect `0000` → `0005` to apply cleanly.
- [ ] **Verify schema** — `SELECT count(*) FROM information_schema.tables WHERE table_schema='public';` (expect 14 tables) and confirm `users.password_reset_token` exists after migration 0005.
- [ ] **R2 bucket** — create `R2_BUCKET_NAME`, generate an access key pair, note `R2_ACCOUNT_ID`. Enable versioning. Optional: custom domain + cache rules for `R2_PUBLIC_BASE_URL` (e.g. `cdn.wallpapermart.com`).
- [ ] **Resend** — create an API key, verify the sending domain, set `RESEND_API_KEY` + `EMAIL_FROM`.
- [ ] **Google OAuth** — create OAuth 2.0 Web client; add `<NEXT_PUBLIC_SITE_URL>/api/auth/google/callback` as an authorized redirect URI; set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
- [ ] **AI providers** — set at least one of `STABILITY_API_KEY` / `REPLICATE_API_KEY` / `FAL_API_KEY` / `HF_API_KEY` / `TOGETHER_API_KEY`.

## 2. Deploy

- [ ] **Vercel project** — import the repo; framework auto-detected as Next.js 16.
- [ ] **Env vars** — all of: `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -hex 32`), `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET` (`openssl rand -hex 16`), R2 vars, `RESEND_API_KEY`, `EMAIL_FROM`, Google pair, AI keys, `DEPLOYMENT_VERSION`/`COMMIT_SHA` (optional).
- [ ] **Cron** — confirm `vercel.json` cron (`17 0 * * *` UTC) shows in **Settings → Cron Jobs**. Note Hobby plans run once/day, within the scheduled hour.
- [ ] **Deploy** and confirm `/api/health` returns `status: "ok"` with `checks: { db, storage, aiProviders, config }`.
- [ ] **Bootstrap admin** — `POST <site>/api/seed` with `x-bootstrap-secret: <BOOTSTRAP_SECRET>` header and the `BOOTSTRAP_ADMIN_*` vars set; then remove the bootstrap vars.

## 3. Domain & SEO

- [ ] **DNS** — point the apex (and `www` / `cdn` as desired) at Vercel; enable HTTPS on all names.
- [ ] **HSTS preload** (optional) — only after apex + subdomains are confirmed HTTPS-only: submit to `hstspreload.org`.
- [ ] **Search consoles** — add the domain in Google Search Console + Bing Webmaster; verify; submit `sitemap.xml`.
- [ ] **Social/OG** — confirm `logobig.png` renders correctly as the OG image.
- [ ] **PWA** — confirm `/manifest.webmanifest` + icons 200; try "Add to Home Screen" on a phone.

## 4. Functional smoke (post-deploy)

- [ ] Register a fresh account → confirm the verification email arrives (or, in dev, the link is logged) → verify.
- [ ] **Password reset** — request a reset on the registered address → click the emailed link → set a new password (≥12 chars) → old session is invalidated → log in with the new password.
- [ ] Google sign-in round-trips through the callback and links to an existing email account.
- [ ] Upload a wallpaper → appears in admin moderation → approve → visible on the homepage within ISR.
- [ ] Download a wallpaper (resolution/format selector) appears in history.
- [ ] Collections, favorites, notifications, and profile tabs behave on prod data.
- [ ] Admin dashboard loads; Jobs tab shows queue state.

## 5. Monitor

- [ ] Point an uptime monitor at `https://<site>/api/health` (alert on non-2xx).
- [ ] Confirm the daily cron ran by checking the scheduler logs / `GET /api/admin/scheduler`.
- [ ] Check `ai_generation_logs` after the first cycle (`/api/admin/ai/usage`).
- [ ] (Post-launch, optional) enable Sentry per the runbook in [OPERATIONS.md](./OPERATIONS.md).
