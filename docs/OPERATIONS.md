# Operations

Runbook for running WallpaperMart in production.

## Startup checklist

1. **Env complete** — all required vars set (`DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`), R2 vars set if `STORAGE_PROVIDER=r2`, at least one AI key set if generation is desired. `src/lib/config.ts` reports errors/warnings at startup and `/api/health` reflects them.
2. **Migrations applied** — run `npm run db:migrate:node` as a release step. Never at request time. Migrations are forward-only: `drizzle/0000_init.sql` is the baseline (full schema incl. Phase 3 tables); later files append.
3. **Bootstrap admin** — `POST /api/bootstrap` with `x-bootstrap-secret` header creates the first admin. Confirm the admin dashboard loads and `/api/health` is `ok`.
4. **Storage reachable** — with R2, upload a test wallpaper and confirm the public URL serves (the `next/image` remote pattern is derived from `R2_PUBLIC_BASE_URL`). With local storage, confirm the volume is mounted and `/app/public/uploads` is writable.
5. **AI providers configured** — `/api/admin/models` lists each provider's configured/healthy state; `/api/admin/ai/usage` shows real usage from `ai_generation_logs`.
6. **Scheduler cron** — schedule `POST /api/admin/scheduler` (admin-authed) once a day to run the generation cycle. The handler registers the `ai_generation` and `cleanup` jobs, enqueues them, and processes the queue.

## Daily / scheduled jobs

The scheduler (`SchedulerService`) does two things in one cycle:

- **AI generation** — distributes up to `AI_DAILY_LIMIT` slots across the active categories, one job per wallpaper. Cross-provider failover happens inside `AIProviderManager`; each attempt is logged to `ai_generation_logs`.
- **Retention cleanup** — deletes `analytics_events` older than 180 days and `search_logs` older than 90 days. Runs as a normal queue job, so it still runs when the daily AI budget is exhausted.

Job status and manual retries are in the admin **Jobs** tab (`/api/admin/jobs`).

## Health checks

`GET /api/health` returns `{ status, version, uptime, requestId, checks }`:

- `db` — `SELECT 1` against the pool.
- `storage` — `probe()` (write + delete a 1-byte object; local storage checks the upload dir).
- `aiProviders` — configured providers and their health; `?deep=1` performs live `healthCheck()` calls on each provider.
- `config` — result of `validateConfig()`.

The endpoint returns `200` for `ok`/`degraded` and `503` only when a hard dependency (db, storage, or config) is in an `error` state. Each check races against `HEALTH_CHECK_TIMEOUT_MS` so a hung dependency can't block the endpoint. Point your load balancer / uptime monitor here.

## Logging

JSON lines to stdout by default (`LOG_FORMAT=json`, `LOG_LEVEL=info`). Every request carries an `x-request-id` (set by middleware) surfaced in logs and in `/api/health`. Hot GET routes log their duration via the `after()` hook.

Unhandled route errors flow through the monitoring facade (`src/lib/monitoring`). `ERROR_REPORTER=console` today; the facade is the Sentry hook point — implementing a `SentryErrorReporter` and switching the env var requires no other changes.

## Backups & recovery

- **Database** — nightly `pg_dump` (or the platform equivalent), retain 14–30 days. Because migrations are forward-only, restoring a pre-migration backup and redeploying an older image is the standard rollback.
- **Objects (R2)** — enable bucket versioning / lifecycle rules on `R2_BUCKET_NAME`. Deletes remove the pointer, not the versioned object.
- **Rollback** — restore the last good database backup, then deploy the previous image/tag. Never run a migration "backwards".

## Storage provider switch + URL backfill

Switching `STORAGE_PROVIDER` only changes where **new** files go. Existing rows keep old URLs. To rewrite stored URLs after a switch:

```sh
node scripts/backfill-storage-urls.mjs
```

It rewrites `image_url`, `preview_url`, `mobile_url`, `desktop_url`, and `thumbnail_url` to the new base. Run it while the app is not serving writes, or accept a brief window where mixed URLs are served.

## Security posture

- **CSP** (production only): `script-src 'self' 'unsafe-inline'`. The `'unsafe-inline'` for scripts is a documented tradeoff — this is a server-rendered app with no third-party scripts today; migrating to a nonce-based CSP is tracked as future work. `style-src 'unsafe-inline'` is required by Tailwind + inline `style=` attributes.
- **Cookies** are `HttpOnly` + `SameSite=Lax` + `Secure` in production.
- **Rate limits** are enforced per-route (login, register, upload, download, like, admin writes, search, seed). `RATE_LIMIT_MEMORY_ENABLED` / `RATE_LIMIT_DB_ENABLED` can be toggled independently; the in-memory fast path resets on restart, the DB backstop persists.
- **CORS** is off unless `CORS_ALLOWED_ORIGINS` is set.

## Capacity & tuning

- `DATABASE_POOL_MAX` caps connections (default 10). Raise it alongside your Postgres `max_connections` budget.
- Homepage and public lists use ISR (5 min) — reads are cached, not per-request queries.
- List endpoints clamp `limit` to 1–100 and `page ≥ 1`; wallpapers/moderation lists use a single `count(*) OVER()` round trip.

## Known pre-existing warnings

- `src/lib/monitoring/logger.ts` references `process.stdout/stderr` — flagged by Turbopack as an Edge Runtime API (used only in Node context). Harmless, logged at build.
- `middleware.ts` uses the deprecated `middleware` file convention (Next 16 prefers `proxy`). Currently working; migration is future work.
- `src/app/upload/page.tsx` uses a raw `<img>` for the data-URL preview (data URLs can't be optimized) — eslint-suppressed, intentional.
- `DownloadModal.tsx` uses a raw `<img>` (pre-existing lint warning).
