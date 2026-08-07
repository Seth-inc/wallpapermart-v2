# Changelog

## Phase 6 — Production Deployment & Public Launch

### Added

- **Password reset flow** (auth launch-readiness): one-time 32-byte token (1h expiry) stored on `users` (`password_reset_token` + `password_reset_token_expires_at`, migration `0005`), emailed via Resend with a styled template matching the verification email. Endpoints `POST /api/auth/forgot-password` (anti-enumeration, rate-limited) and `POST /api/auth/reset-password` (constant-time compare, min 12 chars, destroys the session cookie on success). Client pages `/forgot-password` and `/reset-password` match the login design language; "Forgot password?" link added to the login form.
- **Vercel cron for the daily scheduler**: `vercel.json` defines the daily `GET /api/admin/scheduler` invocation; the route runs the generation/cleanup cycle on cron and accepts `Authorization: Bearer <CRON_SECRET>` (timing-safe) alongside the admin-session cookie. New `CRON_SECRET` env var (config warning when unset).
- **PWA manifest + metadata**: `src/app/manifest.ts` (standalone display, brand theme/background colors), `themeColor`/viewport export in the root layout, `appleWebApp` metadata, and standard 192/512 icons generated from the brand logo (`/public/icons`).

### Changed

- **Security headers** (production): added `Strict-Transport-Security` (1y, `includeSubDomains`, no `preload`) and `Permissions-Policy` (no camera/microphone/geolocation).
- **Bootstrap endpoint** hardened: `x-bootstrap-secret` now compared constant-time; 500 responses no longer echo raw error details.
- **`src/lib/admin.ts`**: added `isCronOrAdminRequest()` — scheduler endpoints accept a cron bearer secret or an admin session.
- **`src/lib/config.ts`**: `CRON_SECRET` reported as a warning when unset.
- **`.gitignore`**: env-file rule tightened to `.env*` with `!.env.example`.
- **Docs**: `ENV_VARS.md`, `DEPLOYMENT.md`, `OPERATIONS.md` updated for cron auth, password reset, HSTS/Permissions-Policy, and a post-launch Sentry runbook.

### Validation

- `npm run typecheck` ✅ (per-step)
- Password reset audited end-to-end at the wiring level (route → service → schema → migration → email → page).

## Phase 5 — Authentication & Accounts

> Phase 5 modules (stateless signed sessions, Google OAuth with PKCE, email verification via Resend, profiles, admin user management) are implemented in the working tree and land together with the Phase 6 launch commit.

## Phase 4 — Product Completion & Launch Readiness

### Added

- **Complete user flows (Modules A/C/D/E)**: real-time notifications (read/unread polling, mark-all-read), collections CRUD with public/private toggle + reorder + share, downloads with resolution/format selector + history page, profiles with avatar/cover upload + favorites/collections tabs, settings rework (email change, password change, account deletion). All mock/placeholder UI replaced with real data.
- **Admin Dashboard (Module B)**: user management (search, role/status, ban/delete), wallpaper metadata/prompt editing, real stats + AI generation + scheduler controls. Fictional sections removed.
- **Search & Discovery (Module F)**: advanced filters — color, orientation, aspect ratio, minimum resolution, AI-only, creator — on explore and search pages.
- **UX polish (Module G)**: toast notifications, error/not-found pages, skeleton loaders, accessibility (aria labels, `/` search shortcut, ESC handling), image lazy-loading, `ConfirmDialog` for destructive actions.
- **Content pipeline (Module H)**: admin bulk import (`POST /api/admin/import`, multi-file, shared category/tags, optional direct approve) and batch metadata/tag/category editing (`POST /api/admin/wallpapers` action `metadata`). Both reuse the existing upload/moderation pipelines.
- **Next 16 Proxy (Module J)**: `src/proxy.ts` replaces the deprecated `middleware.ts` convention (`x-request-id` tagging + optional CORS, unchanged behavior).

### Changed

- **Notifications**: real DB-backed flow (likes, collections, comments on your uploads) replacing the old system.
- **Profiles**: `/profile/[username]` with real stats/tabs; avatar/cover served through the storage provider.
- **Settings**: `displayName`/`bio`, email + password change with re-authentication, account deletion with password confirmation.
- **`src/lib/monitoring/logger.ts`**: log writes moved from `process.stdout`/`process.stderr` to Edge-safe `console` (`%s`-guarded), so the Edge runtime no longer flags it.

### Fixed

- Auth redirect loop after registration/login (sessions now set before client-side redirect).
- `ConfirmDialog` was exported as a named export but imported as default in two pages (typecheck failure in Module G).
- Stale `DownloadModal` `<img>` audit entry — the component already used `next/image`.

### Removed

- Unused dependencies: `dotenv`, `uuid`, `@types/uuid`, `@types/bcryptjs` (all code uses `crypto.randomUUID()`; `uuid` and `bcryptjs` ship their own types).
- Deprecated `src/middleware.ts` (superseded by `src/proxy.ts`).
- Both remaining build warnings: Edge-unsafe `process.*` in the logger, and the deprecated middleware file convention.

### Validation

- `npm run lint` ✅ · `npm run typecheck` ✅ · `npm run build` ✅ (0 errors, 0 warnings)
- Full-flow audit of every user/admin route (Module I): no wiring bugs found.
- Known remaining issues: raw `<img>` for the data-URL preview on `upload/page.tsx` (eslint-suppressed, intentional).

## Phase 3 — Production Infrastructure & Deployment

### Added

- **AI Provider Infrastructure (Module D)**: `AIProviderManager` provides priority-ordered failover across 5 providers (Stability AI, Replicate, fal.ai, Hugging Face, Together AI) with exponential backoff. Every attempt is audited to a new `ai_generation_logs` table (`success` / `error` / `fallback`). `MODEL_OVERRIDES` maps generic model names to provider-specific IDs — the single source of truth for provider names, serving, and health. New admin endpoints: `GET /api/admin/models` (provider status, `?deep=1` for live probes) and `GET /api/admin/ai/usage`. `getAvailableModels()` is now driven by `isConfigured()` instead of hardcoded maps.
- **Versioned DB migrations (Module A)**: `drizzle-kit generate` now emits files into `drizzle/`. `0000_init.sql` is the baseline (full schema incl. new `ai_generation_logs` + `rate_limit_events` tables). New scripts: `db:generate`, `db:migrate`, `db:migrate:node` (`scripts/run-migrations.mjs` — plain-JS migrator for deploy-time runs). Indexes added on all high-traffic access paths. `src/lib/config.ts` performs fail-fast env validation at startup and via `/api/health`; `DATABASE_POOL_MAX` controls pool sizing.
- **Cloud Storage — Cloudflare R2 (Module B)**: `R2Provider` (via `@aws-sdk/client-s3`, SigV4 + endpoint override) with `save` / `delete` / `getUrl` / `probe`. Storage switching is env-only (`STORAGE_PROVIDER=local|r2`). `scripts/backfill-storage-urls.mjs` rewrites stored URLs when switching providers.
- **CDN Preparation (Module C)**: `output: "standalone"`; `next/image` remote patterns derived from `R2_PUBLIC_BASE_URL` (with `*.r2.dev` fallback); immutable `Cache-Control` on `/uploads/*`; `s-maxage` caching on `/api/categories` + `/api/collections`; `ResponsiveWallpaperImage` component for variant selection.
- **Production Security (Module E)**: Hybrid rate limiter (in-memory sliding window + `rate_limit_events` DB backstop) applied to login, register, upload, download, like, admin writes, search, and seed. CSP + security headers (production only). `__Host-` cookie prefix in production. Optional CORS via `CORS_ALLOWED_ORIGINS`. `src/lib/validation.ts` (input sanitization, server-side caps, pagination clamps). `src/middleware.ts` sets `x-request-id` and handles CORS. Fixed raw `IN (...)` interpolation in `AnalyticsService.getTrending` (`inArray`) and JSON-LD `</script>` breakout in `SeoService`.
- **Monitoring & Observability (Module G)**: JSON logger (`src/lib/monitoring/logger.ts`, `LOG_LEVEL`/`LOG_FORMAT`), `monitoring` facade with error reporting sweep across routes/services, `src/instrumentation.ts` (startup config validation + `onRequestError`), request timing on hot GET routes, and expanded `/api/health` (`db`, `storage`, `aiProviders`, `config`; 503 on hard failures; `?deep=1` live AI probes; `DEPLOYMENT_VERSION`/`COMMIT_SHA`).
- **Performance (Module F)**: hashes computed once per upload with an indexed exact-hash branch and bounded recent perceptual scan (500); single-round-trip pagination via `count(*) OVER()` in wallpapers + moderation lists; homepage queries parallelized and moved to ISR (`revalidate = 300`); null-category guard in `getWallpaperBySlug`; daily retention cleanup (`analytics_events` > 180d, `search_logs` > 90d) as a scheduled queue job.
- **Deployment (Module H)**: multi-stage `Dockerfile` (node:22-alpine, standalone bundle) + `docker-entrypoint.sh` (migrate → start) + `.dockerignore`; docs `ENV_VARS.md`, `DEPLOYMENT.md`, `OPERATIONS.md`; expanded `.env.example`.

### Changed

- **`src/lib/ai/`** restructured: `providers/` directory, `config.ts`, `manager.ts`, and a `providers.ts` facade so existing imports keep working. `SchedulerService` no longer implements its own provider fallback — failover lives in the manager.
- **`src/lib/config.ts`** validates env at startup instead of failing at import time; `getConfig()` returns a typed frozen snapshot.
- **Homepage** switched from `force-dynamic` to ISR (`revalidate = 300`).
- **Database schema** grew from 11 to 13 tables (baseline migration covers all current tables).
- **`src/db/index.ts`** honors `DATABASE_POOL_MAX`.

### Security

- CSP applied in production (`script-src 'unsafe-inline'` tradeoff documented in OPERATIONS.md).
- Hybrid rate limiting replaces download-only limiting.
- JSON-LD output escapes `<`, `>`, `&` (fixes `</script>` breakout).
- `__Host-` cookie prefix in production (invalidates pre-existing sessions, pre-prod acceptable).

## Phase 2 — Production Operations & Content Pipeline

### Added

- **Thumbnail Pipeline (Module I)**: `ThumbnailService` generates 4 WebP variants (400px thumb, 1080px mobile, 1920px preview, 2560px desktop) via Sharp. All variants stored through StorageProvider. Hooked into UploadService for automatic generation on upload.
- **Background Job Queue (Module H)**: `JobQueueService` provides database-backed job scheduling with optimistic locking (`UPDATE ... WHERE status = pending`), retry logic, and configurable max attempts. Used by SchedulerService for deferred processing.
- **Duplicate Detection (Module D)**: `DuplicateDetectionService` computes SHA-256 exact hashes and 64-bit dHash (Difference Hash via Sharp) for perceptual comparison. Thresholds: ≥90% similarity auto-rejects, 75-90% flags for review. Integrated into UploadService pipeline.
- **Wallpaper Metadata Engine (Module C)**: `MetadataService` auto-extracts dominant colors via Sharp stats() with 32-level quantization, derives orientation (portrait/landscape/square), computes aspect ratio (×100), and classifies resolution (SD through 8K).
- **Admin Moderation Enhancement (Module A)**: `ModerationService` with full CRUD, bulk operations, search/filter (by title, creator, source, date range), and audit logging to `moderation_logs`. Enhanced admin UI with search bar, filter dropdowns, bulk selection, reject reason modal.
- **Scheduled AI Generation (Module B)**: `SchedulerService` distributes daily generation slots across active categories. Provider failover (SDXL → FLUX Pro). JobQueueService integration for reliable scheduling. Configurable daily limit from env.
- **Analytics Dashboard (Module F)**: `AnalyticsService` with fire-and-forget event recording, daily aggregation, trending, most viewed/downloaded, moderation rates. CSS-only bar charts. Enhanced admin dashboard with trend cards.
- **Download System (Module G)**: `DownloadService` with IP-based rate limiting (30 downloads per 10 minutes), download logging, device-aware variant selection (original/desktop/mobile/preview).
- **SEO Foundation (Module E)**: `SeoService` generates meta titles, descriptions, OpenGraph tags, Twitter cards, canonical URLs, and JSON-LD structured data (schema.org/ImageObject + WebPage). Dynamic sitemap at `/sitemap.xml`. Robots.txt at `/robots.txt`. SEO metadata on all wallpaper pages via `generateMetadata`.

### Changed

- **Database schema**: Expanded from 7 to 11 tables + new columns on `wallpapers` table.
- **UploadService**: Now runs a complete pipeline: save → duplicate detection → metadata extraction → DB insert → thumbnail generation (async) → analytics event.
- **WallpaperService**: View events tracked via AnalyticsService.
- **DownloadService**: Analytics tracking, rate limiting, variant selection.
- **Admin stats endpoint**: Now includes daily trends, most viewed/downloaded, moderation rates.
- **Admin wallpapers endpoint**: Full moderation workflow with search/filter, bulk actions, reject reasons.
- **Wallpaper page**: Split into server wrapper + client component for SEO metadata injection.
- **Root layout**: Enhanced default metadata with OpenGraph, Twitter card, and robots directives.

### Schema Changes

New columns on `wallpapers`:
- `preview_url`, `mobile_url`, `desktop_url` — image variant URLs
- `dominant_colors` (jsonb), `orientation` (varchar), `aspect_ratio` (integer)
- `exact_hash` (varchar-64), `perceptual_hash` (varchar-64)
- `duplicate_of` (integer, self-referencing FK), `duplicate_confidence` (integer)
- `last_download` (timestamp)

New tables (4):
- `moderation_logs` — audit trail for admin moderation actions
- `download_logs` — download history with IP tracking
- `analytics_events` — time-series analytics data
- `job_queue` — database-backed job scheduling

## Phase 0 — Production Foundation

### Changed

- **Authentication**: Replaced forgeable Base64 tokens with HMAC SHA256 signed sessions stored in HttpOnly cookies. Removed all localStorage auth.
- **Registration**: Minimum password length raised from 6 to 12 characters.
- **Login/Register**: No longer return `token` in JSON response bodies. Auth is cookie-only.
- **Wallpaper default status**: Changed from `approved` to `pending`. New uploads require admin approval before appearing publicly.
- **Homepage**: Removed auto-seeding logic. Displays "No wallpapers yet" on fresh installations.
- **drizzle.config**: Migrated from `drizzle.config.json` to `drizzle.config.ts` — reads `DATABASE_URL` from environment, throws if missing.
- **package.json**: Renamed project from `nextjs-postgresql-template` to `wallpapermart`. Added `db:push` and `db:studio` scripts.
- **Admin routes**: Consolidated duplicated auth checks into a shared `isAdminRequest()` helper.

### Added

- `src/lib/session.ts` — HMAC SHA256 session creation, verification (timing-safe), and cookie management.
- `src/lib/admin.ts` — Shared `isAdminRequest()` helper for admin route protection.
- `.env.example` — Documentation for all required environment variables.
- `.gitignore` — Comprehensive ignores (`.env`, `node_modules`, `.next`, etc.).
- `docs/ROADMAP.md` — Future development phases.
- `docs/PROJECT_AUDIT.md` — Current architecture documentation.
- `docs/CHANGELOG.md` — Project milestone history.

### Removed

- `src/lib/auth.ts` — Client-side localStorage auth helpers (no longer needed).
- Demo admin login button with hardcoded credentials (`admin@wallpapermart.com / admin123`).
- Auto-seeding on homepage load.
- Demo wallpaper data (`SEED_WALLPAPERS`, `SEED_COLLECTIONS`, `ADMIN_EMAIL` from seed-data.ts).
- `drizzle.config.json` (hardcoded database URL).

### Security

- All authentication tokens are now HMAC SHA256 signed with `AUTH_SECRET`.
- Signature verification uses `crypto.timingSafeEqual` for side-channel resistance.
- Bootstrap endpoint requires `x-bootstrap-secret` header matching server-configured `BOOTSTRAP_SECRET`.
- Weak passwords (under 12 characters) are rejected at the API level.
