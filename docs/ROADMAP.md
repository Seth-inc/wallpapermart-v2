# WallpaperMart — Roadmap

## Phase 0: Production Foundation ✅
- [x] Repository cleanup (remove demo data, auto-seeding)
- [x] Secure environment configuration (.env.example, .gitignore)
- [x] Replace drizzle.config.json with drizzle.config.ts
- [x] Secure authentication (HMAC SHA256 signed sessions, HttpOnly cookies)
- [x] Admin API protection (shared `isAdminRequest` helper)
- [x] Strong password policy (minimum 12 characters for registration)
- [x] Auth provider cleanup (no localStorage, cookie-based auth)
- [x] Bootstrap system (one-time setup via BOOTSTRAP_SECRET)
- [x] Remove auto-seeding (never create data automatically)
- [x] Wallpaper default status changed to `pending` (requires moderation)
- [x] Homepage shows only approved wallpapers
- [x] Documentation (ROADMAP, PROJECT_AUDIT, CHANGELOG)
- [x] package.json project name and scripts

## Phase 1: Upload & Media Pipeline ✅
- [x] Real image upload with drag-and-drop
- [x] Image processing / resizing / thumbnail generation
- [x] Cloud-ready storage abstraction (StorageProvider)
- [x] AI wallpaper generation (Stability AI + Replicate)

## Phase 2: Production Operations & Content Pipeline ✅

### Module A — Admin Moderation Enhancement ✅
- [x] Moderator queue with search/filter
- [x] Bulk approve/reject/delete
- [x] Reject reason required workflow
- [x] Audit logging (moderation_logs table)

### Module B — Scheduled AI Generation ✅
- [x] Daily generation scheduler with category rotation
- [x] Provider failover (SDXL → FLUX Pro)
- [x] Configurable daily limit (AI_DAILY_LIMIT env var)
- [x] Job queue integration for reliable scheduling

### Module C — Wallpaper Metadata Engine ✅
- [x] Dominant color extraction (Sharp stats + quantization)
- [x] Orientation detection (portrait/landscape/square)
- [x] Aspect ratio computation
- [x] Resolution classification (SD through 8K)

### Module D — Duplicate Detection ✅
- [x] SHA-256 exact hash comparison
- [x] Perceptual hash (dHash via Sharp, 64-bit)
- [x] Auto-reject at ≥90% similarity
- [x] Flag for review at 75-90% similarity

### Module E — SEO Foundation ✅
- [x] Dynamic per-wallpaper meta tags
- [x] OpenGraph + Twitter card support
- [x] JSON-LD structured data (schema.org/ImageObject)
- [x] Dynamic sitemap (`/sitemap.xml`)
- [x] Robots.txt (`/robots.txt`)
- [x] Server-side metadata injection via `generateMetadata`

### Module F — Analytics Dashboard ✅
- [x] Event tracking (views, downloads, likes, uploads, searches)
- [x] Daily aggregation queries
- [x] Most viewed/downloaded trending
- [x] Moderation approval/rejection rates
- [x] CSS-only bar charts in admin UI

### Module G — Download System ✅
- [x] IP-based rate limiting (30 per 10 min)
- [x] Download history logging (download_logs table)
- [x] Device-aware variant selection
- [x] Wallpaper download statistics

### Module H — Background Jobs ✅
- [x] Database-backed job queue (job_queue table)
- [x] Optimistic locking for concurrent processing
- [x] Retry logic with configurable max attempts
- [x] Admin queue management endpoint

### Module I — Thumbnail Pipeline ✅
- [x] Sharp-based 4-variant generation (400px / 1080px / 1920px / 2560px)
- [x] All WebP output
- [x] StorageProvider integration (no direct fs)
- [x] Auto-generation on upload

### Module J — Verification ✅
- [x] TypeScript typecheck passes
- [x] ESLint passes (no errors)
- [x] Production build succeeds
- [x] No filesystem access outside StorageProvider
- [x] No duplicated business logic
- [x] New features match existing service patterns
- [x] Documentation updated

## Phase 3: Production Infrastructure & Deployment ✅

### Module A — Production Database ✅
- [x] Versioned migration files (`drizzle/0000_init.sql` baseline)
- [x] `db:generate` / `db:migrate` / `db:migrate:node` scripts
- [x] Indexes on high-traffic access paths
- [x] New tables: `ai_generation_logs`, `rate_limit_events`
- [x] Central env validation (`src/lib/config.ts`)
- [x] Configurable pool size (`DATABASE_POOL_MAX`)

### Module B — Cloud Storage (R2) ✅
- [x] `R2Provider` via `@aws-sdk/client-s3` (SigV4 + endpoint override)
- [x] Env-only provider switch (`STORAGE_PROVIDER=local|r2`)
- [x] Storage `probe()` for health checks
- [x] URL backfill script for provider switches

### Module C — CDN Preparation ✅
- [x] `output: "standalone"` build
- [x] `next/image` remote patterns from `R2_PUBLIC_BASE_URL`
- [x] Immutable cache headers on `/uploads/*`; `s-maxage` on public lists
- [x] `ResponsiveWallpaperImage` variant selection component

### Module D — AI Provider Infrastructure ✅
- [x] 5 providers (Stability AI, Replicate, fal.ai, Hugging Face, Together AI)
- [x] `AIProviderManager` — priority failover + exponential backoff
- [x] `ai_generation_logs` audit (success / error / fallback)
- [x] `MODEL_OVERRIDES` single source of truth
- [x] Admin `/api/admin/models` + `/api/admin/ai/usage`
- [x] `getAvailableModels()` driven by `isConfigured()`

### Module E — Production Security ✅
- [x] Hybrid rate limiter (memory + DB backstop)
- [x] CSP + security headers (production only)
- [x] `__Host-` cookie prefix in production
- [x] Optional CORS (`CORS_ALLOWED_ORIGINS`)
- [x] Input validation (`src/lib/validation.ts`, pagination clamps)
- [x] `x-request-id` proxy (Next 16 `proxy.ts`)
- [x] SQL injection fix (`inArray`) + JSON-LD `</script>` escape

### Module F — Performance ✅
- [x] Single-hash upload pipeline (indexed exact + bounded perceptual scan)
- [x] `count(*) OVER()` pagination (no separate COUNT)
- [x] Parallelized homepage + ISR (`revalidate = 300`)
- [x] Null-category guard in `getWallpaperBySlug`
- [x] Retention cleanup job (analytics 180d, search logs 90d)

### Module G — Monitoring & Observability ✅
- [x] JSON logger (`LOG_LEVEL` / `LOG_FORMAT`)
- [x] `monitoring` facade + error-reporting sweep (Sentry-ready)
- [x] `instrumentation.ts` (startup validation + `onRequestError`)
- [x] Request timing on hot GET routes
- [x] Expanded `/api/health` (db, storage, aiProviders, config)

### Module H — Deployment ✅
- [x] Multi-stage `Dockerfile` + `docker-entrypoint.sh` (migrate → start)
- [x] `.dockerignore`
- [x] Docs: `ENV_VARS.md`, `DEPLOYMENT.md`, `OPERATIONS.md`
- [x] Docs updated: ARCHITECTURE, CHANGELOG, PROJECT_AUDIT, ROADMAP
- [x] `.env.example` expanded
- [x] Deliverables: modified-file summary, migration changes, new env vars, tech debt, deployment checklist

## Product Completion & Launch Readiness ✅ (Guideline Phase 4)

### Module A — Complete Every User Flow ✅
- [x] Real-time notifications (read/unread, auto-polling, mark-all-read)
- [x] Auth flow fixed end-to-end (register → login → session → logout; no pending-redirect loop)
- [x] All mock/placeholder UI removed (real data everywhere)

### Module B — Admin Dashboard ✅
- [x] User management (list, search, role/status, ban/delete)
- [x] Wallpaper moderation (metadata/prompt editing, approve/reject/delete)
- [x] Real stats + AI generation + scheduler controls (no fictional sections)

### Module C — Collections ✅
- [x] Full CRUD + public/private toggle + reorder + share
- [x] Real collection detail + saved pages (ConfirmDialog for destructive actions)

### Module D — Downloads ✅
- [x] Real resolution/format selector with correct filenames
- [x] Download history page; fake ad removed

### Module E — Profiles ✅
- [x] Avatar/cover upload, real stats/tabs, favorites + collections sub-pages
- [x] Settings rework (email change, password change, account deletion); fake toggles removed

### Module F — Search & Discovery ✅
- [x] Advanced filters: color / orientation / aspect ratio / minimum resolution / AI-only / creator
- [x] Filter UI on explore + search pages

### Module G — UX Polish ✅
- [x] Toasts, error/not-found pages, skeleton loaders, a11y (aria labels, shortcuts), image lazy-loading
- [x] `ConfirmDialog` for all destructive actions

### Module H — Content Pipeline ✅
- [x] Admin bulk import (multi-file, shared category/tags, optional direct approve)
- [x] Batch metadata / tag / category editing (single shared validation)

### Module I — Testing ✅
- [x] Full-flow audit of every user + admin flow (no wiring bugs found)
- [x] lint / typecheck / production build all pass

### Module J — Launch Readiness ✅
- [x] Dead code removed (no unused components or lib files; no `console.log`)
- [x] Unused dependencies removed: `dotenv`, `uuid`, `@types/uuid`, `@types/bcryptjs`
- [x] `middleware.ts` → `proxy.ts` (Next 16 convention); logger Edge-unsafe `process.*` writes removed — zero build warnings
- [x] Documentation updated (CHANGELOG, ROADMAP, PROJECT_AUDIT, ARCHITECTURE, OPERATIONS)
- [x] Final deliverables report produced

## Phase 4: Community & Social
- [ ] Email verification
- [ ] Password reset flow
- [ ] OAuth / social login (Google, GitHub)
- [ ] User profiles (follow, collections, stats)
- [ ] Comments on wallpapers
- [ ] User reputation / badges

## Phase 5: Platform Maturity
- [ ] Advanced analytics (time-on-page, user journeys)
- [ ] Image CDN optimization
- [ ] Payments / tipping for creators
- [ ] Public API with dedicated rate limits
- [ ] CI/CD pipelines (GitHub Actions)
- [ ] Nonce-based CSP
- [ ] Accessibility audit
- [ ] PWA / offline support

## Phase 6: Enterprise Scale
- [ ] Multi-region database replication
- [ ] Read replicas for query offloading
- [ ] Edge caching (CDN for static + API)
- [ ] Comprehensive test suite (unit, integration, E2E)
- [ ] Monitoring / observability (OpenTelemetry)
- [ ] WebSocket real-time updates

---

*See [ARCHITECTURE.md](./ARCHITECTURE.md) for current architecture.*
*See [PROJECT_AUDIT.md](./PROJECT_AUDIT.md) for audit status.*
*See [CHANGELOG.md](./CHANGELOG.md) for release history.*
