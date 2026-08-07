# Environment Variables

All configuration is through environment variables. `src/lib/config.ts` validates the critical subset at startup — `/api/health` reports a `503` until hard errors are fixed.

Copy `.env.example` and fill in the values you need. Never commit `.env` files.

## Required

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string, e.g. `postgres://user:pass@host:5432/wallpapermart`. |
| `AUTH_SECRET` | 32+ random bytes for HMAC session signing — `openssl rand -hex 32`. Changing it invalidates all sessions. |
| `NEXT_PUBLIC_SITE_URL` | Public origin for canonical/SEO URLs, e.g. `https://wallpapermart.com`. Falls back to a placeholder if unset. |

## Bootstrap (one-time admin setup)

Used only by `POST /api/seed` to create the first admin account.

| Variable | Description |
|----------|-------------|
| `BOOTSTRAP_SECRET` | One-time setup secret, sent as the `x-bootstrap-secret` header. |
| `BOOTSTRAP_ADMIN_EMAIL` | Admin email created by the bootstrap endpoint. |
| `BOOTSTRAP_ADMIN_USERNAME` | Admin username. |
| `BOOTSTRAP_ADMIN_PASSWORD` | Admin password (min 12 characters). |

## Storage

| Variable | Description |
|----------|-------------|
| `STORAGE_PROVIDER` | `local` (default) or `r2`. `s3` is reserved. Swapping providers is env-only — no code change. |
| `R2_ACCOUNT_ID` | Cloudflare R2 account ID (required when `STORAGE_PROVIDER=r2`). |
| `R2_ACCESS_KEY_ID` | R2 access key ID (required when r2). |
| `R2_SECRET_ACCESS_KEY` | R2 secret access key (required when r2). |
| `R2_BUCKET_NAME` | Bucket name (required when r2). |
| `R2_PUBLIC_BASE_URL` | Public base URL for the bucket/CDN, e.g. `https://cdn.wallpapermart.com`. Also drives the `next/image` remote pattern. If omitted, `getUrl()` returns bare paths and health reports degraded storage. |

Existing database rows keep whatever URL scheme they were written with. When switching providers, run `node scripts/backfill-storage-urls.mjs` to rewrite stored URLs (see [OPERATIONS.md](./OPERATIONS.md)).

## AI Providers

At least one provider key is required for AI generation (`/api/admin/generate`, the daily scheduler). Configure several for automatic failover.

| Variable | Description |
|----------|-------------|
| `STABILITY_API_KEY` | Stability AI (Stable Diffusion XL, Stable Diffusion 3). |
| `REPLICATE_API_KEY` | Replicate (flux-pro, flux-schnell, flux-dev, sdxl-base). |
| `FAL_API_KEY` | fal.ai (flux-schnell, flux-dev, flux-pro, flux-pro-1.1). |
| `HF_API_KEY` | Hugging Face Inference (flux-schnell, flux-dev, stable-diffusion-xl, sdxl-base). |
| `TOGETHER_API_KEY` | Together AI (flux-schnell, flux-dev, stable-diffusion-xl, sdxl-base). |
| `AI_PROVIDER_PRIORITY` | Comma-separated failover order, e.g. `fal.ai,Stability AI,Replicate`. Defaults to the built-in order. Unknown names produce a config warning. |
| `AI_PROVIDER_RETRY_COUNT` | Retries per provider on transient failure (0–10, default 2). |
| `AI_PROVIDER_RETRY_DELAY_MS` | Base delay between retries; backoff doubles each attempt (0–60000, default 1000). |
| `AI_DAILY_LIMIT` | Daily AI generation slot cap (1–10000, default 50). |
| `AI_CATEGORIES` | Comma-separated scheduler categories (defaults to a built-in set). |
| `AI_MODEL` | Preferred model — one of the generic model names (default `stable-diffusion-xl`). |

Every generation attempt is audited in the `ai_generation_logs` table (provider, model, status: `success` / `error` / `fallback`, duration, error). View it via `GET /api/admin/ai/usage`.

`OPENAI_API_KEY` is reserved and unused.

## Rate Limiting

Hybrid limiter — in-memory fast path + PostgreSQL backstop. Both default to enabled.

| Variable | Description |
|----------|-------------|
| `RATE_LIMIT_MEMORY_ENABLED` | Enable the in-memory sliding-window fast path (`true`). |
| `RATE_LIMIT_DB_ENABLED` | Enable the `rate_limit_events` backstop (`true`). |

## Security

| Variable | Description |
|----------|-------------|
| `CORS_ALLOWED_ORIGINS` | Comma-separated origins allowed cross-origin API access. When empty, no CORS headers are emitted (same-origin only — preserves current behavior). |
| `BOOTSTRAP_SECRET` | See Bootstrap section above. |

## Auth: Google Sign-In

Optional — when either credential is missing, `/api/auth/google` redirects back to `/login?error=oauth` and health reports a warning.

| Variable | Description |
|----------|-------------|
| `GOOGLE_CLIENT_ID` | OAuth 2.0 client ID from Google Cloud Console (Web application type). |
| `GOOGLE_CLIENT_SECRET` | Matching client secret. |
| — | The authorized redirect URI must be `<NEXT_PUBLIC_SITE_URL>/api/auth/google/callback` and registered in the console. The flow uses the OAuth `state` parameter plus PKCE. |

## Auth: Email Verification & Password Reset

| Variable | Description |
|----------|-------------|
| `RESEND_API_KEY` | Resend API key. When unset, the verification and password-reset flows run in dev mode and log their links to the server console instead of sending. |
| `EMAIL_FROM` | Sender for verification/reset emails; the domain must be verified in Resend. Defaults to `WallpaperMart <no-reply@wallpapermart.com>`. |

Both flows are anti-enumeration: the endpoints return a generic success whether or not the address is registered, and a reset/verification link is never leaked into a response in a configured environment.

## Scheduler Cron (Vercel)

| Variable | Description |
|----------|-------------|
| `CRON_SECRET` | Random string of 16+ chars. When set as a Vercel project env var, Vercel Cron sends it as `Authorization: Bearer <CRON_SECRET>` on the daily scheduler invocation so the cycle runs without an admin session cookie. The scheduler also accepts an admin session as a fallback. Generate with `openssl rand -hex 16`. |

## Logging & Observability

| Variable | Description |
|----------|-------------|
| `LOG_LEVEL` | `debug` / `info` / `warn` / `error` (default `info`). |
| `LOG_FORMAT` | `json` (default) or `pretty`. |
| `ERROR_REPORTER` | `console` (default). `sentry` is reserved — the monitoring facade is the hook point. |
| `HEALTH_CHECK_TIMEOUT_MS` | Per-check timeout for `/api/health` (100–30000, default 3000). |
| `DEPLOYMENT_VERSION` | Reported by `/api/health` as `version` (e.g. a git tag). |
| `COMMIT_SHA` | Reported by `/api/health` as the deploy commit. |

## Performance

| Variable | Description |
|----------|-------------|
| `DATABASE_POOL_MAX` | Max pg pool connections (1–100, default 10). |
