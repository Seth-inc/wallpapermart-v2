# Deployment

WallpaperMart deploys as a standard Next.js 16 app. Three facts shape every deployment:

1. **Migrations are a deploy-time step.** Drizzle migrations (`drizzle/`) are versioned and forward-only. Run `npm run db:migrate:node` (or the CLI `npm run db:migrate`) **before** starting the new version — never at request time.
2. **Storage is R2 in production.** Vercel's filesystem is ephemeral, so `STORAGE_PROVIDER=local` does not persist there. Cloud deployments should set `STORAGE_PROVIDER=r2` (see [ENV_VARS.md](./ENV_VARS.md)). The Docker image keeps working with `local` via a mounted volume.
3. **ISR replaces request-time queries.** Static pages use `revalidate` (homepage: 5 min; sitemap: 4 h) instead of `force-dynamic`, so reads don't hit the database on every visit.

## Option A — Vercel

1. Push the repo to GitHub and import it in Vercel.
2. Add the environment variables from [ENV_VARS.md](./ENV_VARS.md) (all of `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, plus R2 and AI keys). The build framework is Next.js 16, automatically detected.
3. **Set a release/migration step.** Recommended: a GitHub Action that runs `npm run db:migrate:node` before Vercel deploys, or a prebuild hook in Vercel. Vercel's filesystem is ephemeral — this is fine, the migration just needs a network path to the database.
4. Deploy. Set `DEPLOYMENT_VERSION` / `COMMIT_SHA` if you want them in `/api/health`.

### Daily AI generation cron

`vercel.json` defines the daily scheduler invocation (currently `17 0 * * *` UTC, once per day — the maximum a Hobby plan allows):

```json
{
  "crons": [
    { "path": "/api/admin/scheduler", "schedule": "17 0 * * *" }
  ]
}
```

Vercel Cron calls the path with an HTTP **GET** and attaches `x-vercel-cron-schedule`. The scheduler route runs the daily generation/cleanup cycle when it sees that header **and** a matching `Authorization: Bearer <CRON_SECRET>` (the secret must be set as a Vercel project env var). Admin-session requests keep working for manual dashboard runs. On Hobby, invocations may land anywhere within the scheduled hour — the scheduler is reconciliation-based (DB job queue, `SKIP LOCKED`), so a missed or duplicate run is safe.

Notes:

- `output: "standalone"` is set in `next.config.ts` — harmless on Vercel, required for Docker.
- The CSP security header is applied only when `NODE_ENV=production`, so Vercel production builds get it automatically.

## Option B — Docker

A multi-stage `Dockerfile` builds a minimal image from the Next.js standalone bundle (`node:22-alpine`), runs migrations from the entrypoint, and starts the server as a non-root user.

### Build

```sh
docker build -t wallpapermart .
```

`DATABASE_URL` is **not** needed at build time — config validation is skipped during `next build`.

### Run (with R2, production)

```sh
docker run -d --name wallpapermart \
  -p 3000:3000 \
  --env-file .env.production \
  wallpapermart
```

`.env.production` contains the full variable set (see [ENV_VARS.md](./ENV_VARS.md)). `STORAGE_PROVIDER=r2` so uploads are persistent.

### Run (with local storage)

Local storage writes to `/app/public/uploads`. Mount a writable volume:

```sh
docker volume create wallpapermart-uploads
docker run -d --name wallpapermart \
  -p 3000:3000 \
  -v wallpapermart-uploads:/app/public/uploads \
  --env-file .env.production \
  wallpapermart
```

The image pre-creates `/app/public/uploads` owned by the `nextjs` user so the named volume inherits correct permissions.

### Entrypoint behavior

`docker-entrypoint.sh` runs `node scripts/run-migrations.mjs` (plain-JS migrator, no CLI), then `exec node server.js`. If the database is unreachable, the container exits with a non-zero status — your orchestrator sees a failed health check.

## After deploy

- Hit `/api/health` — expect `status: "ok"` with `checks: { db, storage, aiProviders, config }`.
- Bootstrap the first admin via `POST /api/seed` with the `x-bootstrap-secret` header (or do it before going live).
- The daily AI generation cycle is handled by the Vercel cron defined in `vercel.json` (see above). On non-Vercel hosts, trigger it with a scheduled `POST /api/admin/scheduler` (admin session) or GET with the cron bearer header (see [OPERATIONS.md](./OPERATIONS.md)).

## Switching storage providers

`STORAGE_PROVIDER` is read at runtime — no rebuild required.

- **local → R2**: set the R2 vars, set `STORAGE_PROVIDER=r2`, deploy. New uploads use R2 URLs. Existing rows still point at `/uploads/...`; run `node scripts/backfill-storage-urls.mjs` to rewrite them (documented in [OPERATIONS.md](./OPERATIONS.md)).
- **R2 → local**: set `STORAGE_PROVIDER=local`, deploy. Local storage must be on the same host or a mounted volume to be reachable.
