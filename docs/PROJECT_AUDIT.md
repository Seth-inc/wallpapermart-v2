# WallpaperMart — Project Audit

## Overview

WallpaperMart is a free, AI-powered wallpaper platform built with Next.js 16 (App Router), PostgreSQL (via Drizzle ORM), and Tailwind CSS 4. The application allows users to browse, search, download, and upload wallpapers.

Phases 0–4 are complete. The marketplace operates as a self-operating content system (scheduled AI generation, moderation, analytics, SEO) on production-ready infrastructure (versioned migrations, cloud storage, hybrid rate limiting, monitoring, Docker/Vercel deployment), with every user and admin flow finished (auth, upload/download, favorites, collections, profiles, settings, search/filters, notifications, admin dashboard, content import).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript 5.9 |
| Styling | Tailwind CSS 4.1 |
| Database | PostgreSQL (via Drizzle ORM 0.45) |
| Migrations | Drizzle Kit (versioned files) |
| Auth | HMAC SHA256 signed sessions (HttpOnly cookies) |
| Password Hashing | bcryptjs |
| Image Processing | Sharp (thumbnails, metadata, hashing) |
| Storage | StorageProvider (local / Cloudflare R2) |
| AI Providers | Stability AI, Replicate, fal.ai, Hugging Face, Together AI |
| UI Icons | Lucide React |

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full architecture document.

### Key Patterns

- **Layer separation**: API routes → Services → Storage Provider / AIProviderManager → Database
- **Services** contain all business logic — one domain per service
- **Thin routes** parse/validate requests and delegate to services
- **StorageProvider** abstracts file I/O (local / R2 interchangeability via env)
- **AIProviderManager** owns provider selection, failover, and audit — services never pick providers
- **Singleton export**: each service exports `export const svc = new ServiceClass()`
- **No direct `fs` access**: all file I/O through StorageProvider only
- **Deploy-time migrations**: versioned files, run via `npm run db:migrate:node`

### Services (12 total)

| Service | Module | File | Purpose |
|---------|--------|------|---------|
| `WallpaperService` | Core | `WallpaperService.ts` | Public queries, search, related |
| `UploadService` | Core | `UploadService.ts` | Upload pipeline |
| `GenerationService` | Core | `GenerationService.ts` | AI generation |
| `ThumbnailService` | I | `ThumbnailService.ts` | 4-variant WebP generation |
| `JobQueueService` | H | `JobQueueService.ts` | DB-backed job scheduling |
| `DuplicateDetectionService` | D | `DuplicateDetectionService.ts` | Perceptual hashing |
| `MetadataService` | C | `MetadataService.ts` | Image metadata extraction |
| `ModerationService` | A | `ModerationService.ts` | Admin moderation + audit |
| `SchedulerService` | B | `SchedulerService.ts` | Daily AI generation + retention cleanup |
| `AnalyticsService` | F | `AnalyticsService.ts` | Event tracking + trends |
| `DownloadService` | G | `DownloadService.ts` | Rate-limited downloads |
| `SeoService` | E | `SeoService.ts` | SEO metadata generation |

### Database Schema (13 tables)

**Phase 1 tables (7):** users, wallpapers, collections, collection_wallpapers, wallpaper_likes, search_logs, categories

**Phase 2 additions:** previewUrl, mobileUrl, desktopUrl, dominantColors, orientation, aspectRatio, exactHash, perceptualHash, duplicateOf, duplicateConfidence, lastDownload; tables moderation_logs, download_logs, analytics_events, job_queue

**Phase 3 tables (2):** ai_generation_logs (provider audit), rate_limit_events (rate-limit backstop)

All high-traffic access paths are indexed; the migration baseline (`drizzle/0000_init.sql`) captures the full current schema.

## Security

- Passwords: bcrypt with cost factor 10, minimum 12 characters
- Sessions: HMAC SHA256 signed, timing-safe comparison, `AUTH_SECRET` required
- Cookies: HttpOnly, SameSite=Lax, Secure + `__Host-` prefix in production
- Admin routes: all use `isAdminRequest()` helper
- Bootstrap: one-time setup requires `x-bootstrap-secret` header
- Rate limiting: hybrid in-memory + DB backstop (login, register, upload, download, like, admin writes, search, seed)
- CSP + security headers in production (nonce-CSP deferred — see OPERATIONS.md)
- CORS only when `CORS_ALLOWED_ORIGINS` is set
- No hardcoded secrets — all via environment variables (validated by `src/lib/config.ts`)

## Observability

- JSON logs (`LOG_LEVEL` / `LOG_FORMAT`), `x-request-id` propagated from proxy
- `monitoring.reportError` facade (console today, Sentry-ready)
- `GET /api/health` — db, storage, aiProviders (config-based; `?deep=1` live probes), config; 503 on hard failures
- `ai_generation_logs` — full provider usage/audit trail

## Verification Status

- ✅ `npm run typecheck` — passes (0 errors)
- ✅ `npm run lint` — passes (0 errors, warnings are pre-existing)
- ✅ `npm run build` — passes (production build succeeds; standalone output)
- ✅ `npm run db:generate` / `db:migrate` — versioned migrations
- ✅ No `fs` imports outside `src/lib/storage/`
- ✅ No duplicated business logic (all routes delegate to services)
- ✅ All new features use existing service pattern (singleton exports)
- ✅ Documentation updated (ARCHITECTURE, CHANGELOG, ROADMAP, ENV_VARS, DEPLOYMENT, OPERATIONS)

### Known Pre-existing Issues

- `src/app/upload/page.tsx` — uses `<img>` instead of `next/image` for a data-URL preview (data URLs can't be optimized; eslint-suppressed, intentional)

### Resolved in Phase 4 (Module J)

- `src/middleware.ts` — deprecated `middleware` convention migrated to `src/proxy.ts` (Next 16 `proxy` export). Zero build warnings.
- `src/lib/monitoring/logger.ts` — replaced `process.stdout/stderr` writes with Edge-safe `console` writes; Turbopack no longer flags it.
- `DownloadModal.tsx` raw `<img>` — already migrated to `next/image`; stale audit entry removed.
- Removed unused dependencies: `dotenv`, `uuid`, `@types/uuid`, `@types/bcryptjs`.

### Deferred / Future Work

- Nonce-based CSP (`script-src 'unsafe-inline'` tradeoff)
- `STORAGE_PROVIDER=s3` (generic S3 backend — R2 uses the same interface)
- `ERROR_REPORTER=sentry` (facade in place)
- Test suite (unit / integration / E2E)
