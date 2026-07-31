# WallpaperMart — Architecture

## Overview

WallpaperMart is a free, AI-powered wallpaper platform built with Next.js 16 (App Router), PostgreSQL (via Drizzle ORM), and Tailwind CSS 4. The application allows users to browse, search, download, and upload wallpapers, with scheduled AI generation, moderation, analytics, and SEO.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript 5.9 |
| Styling | Tailwind CSS 4.1 |
| Database | PostgreSQL (via Drizzle ORM 0.45, node-postgres) |
| Migrations | Drizzle Kit (versioned files in `drizzle/`) |
| Auth | HMAC SHA256 signed sessions (HttpOnly cookies) |
| Password Hashing | bcryptjs |
| Image Processing | Sharp (thumbnails, metadata, hashing) |
| Storage | StorageProvider abstraction (local filesystem / Cloudflare R2) |
| AI Providers | Stability AI, Replicate, fal.ai, Hugging Face, Together AI |
| Observability | Hand-rolled JSON logger + monitoring facade (Sentry-ready) |
| UI Icons | Lucide React |
| Deployment | Vercel or Docker (`output: "standalone"`) |

## Architecture Pattern

```
API Routes → Services → AI Provider Manager / Storage Provider → Database
```

- **API routes** are thin — parse requests, call services, return responses
- **Services** contain all business logic — one domain per service
- **Storage Provider** abstracts file I/O (local / R2)
- **AIProviderManager** owns provider selection, failover, retry/backoff, and usage auditing — services never pick a provider
- **Database** accessed exclusively through Drizzle ORM queries

All services use the **singleton export pattern**:
```ts
export const serviceName = new ServiceName();
```

## Directory Structure

```
src/
├── app/                         # Next.js App Router
│   ├── admin/                   # Admin dashboard + moderation UI
│   ├── api/                     # API routes (thin)
│   │   ├── admin/               # Admin-only endpoints
│   │   │   ├── ai/usage/        # AI provider usage stats
│   │   │   ├── analytics/       # Analytics data
│   │   │   ├── generate/        # AI generation
│   │   │   ├── jobs/            # Job queue management
│   │   │   ├── models/          # AI provider/model status
│   │   │   ├── scheduler/       # Scheduler controls
│   │   │   ├── stats/           # Dashboard statistics
│   │   │   └── wallpapers/      # Moderation CRUD
│   │   ├── auth/                # Auth (login, register, me, logout)
│   │   ├── wallpapers/          # Public wallpaper endpoints
│   │   └── ...                  # Other public endpoints
│   ├── wallpaper/[slug]/        # Wallpaper detail page
│   │   ├── page.tsx             # Server component with SEO metadata
│   │   └── WallpaperClient.tsx  # Client-side interactions
│   ├── sitemap.ts               # Dynamic sitemap (ISR)
│   ├── robots.ts                # robots.txt
│   └── layout.tsx               # Root layout with default SEO
├── components/                  # React components
├── db/
│   ├── index.ts                 # Lazy pg pool singleton
│   └── schema.ts                # Drizzle schema (13 tables)
├── lib/
│   ├── services/                # Business logic layer
│   ├── ai/                      # AI provider infrastructure
│   │   ├── config.ts            # Provider names, priority, model overrides
│   │   ├── manager.ts           # AIProviderManager (failover + audit)
│   │   ├── providers/           # stability, replicate, fal, huggingface, together
│   │   ├── providers.ts         # Facade re-export (old imports keep working)
│   │   └── types.ts             # AIModelName, AIProvider, ProviderHealth
│   ├── monitoring/
│   │   ├── logger.ts            # JSON logger (swappable interface)
│   │   ├── index.ts             # monitoring facade (console/Sentry)
│   │   ├── health.ts            # runHealthChecks for /api/health
│   │   └── timing.ts            # Request timing for hot GET routes
│   ├── rate-limit/              # Hybrid limiter (memory + DB backstop)
│   │   ├── memory.ts            # In-memory sliding window
│   │   ├── db.ts                # rate_limit_events upsert
│   │   ├── rules.ts             # Central RATE_LIMIT_RULES
│   │   └── index.ts             # RateLimitService.withRateLimit
│   ├── storage/                 # StorageProvider abstraction
│   │   ├── index.ts             # Provider factory (local / r2)
│   │   ├── types.ts             # StorageProvider interface
│   │   ├── LocalStorageProvider.ts  # Local filesystem implementation
│   │   └── R2Provider.ts        # Cloudflare R2 (S3-compatible)
│   ├── admin.ts                 # isAdminRequest helper
│   ├── config.ts                # Env validation + typed config
│   ├── session.ts               # HMAC SHA256 session management
│   ├── validation.ts            # Input sanitization / caps
│   ├── visitor.ts               # Anonymous visitor ID cookie
│   └── seed-data.ts             # Default categories
├── instrumentation.ts           # register() config validation, onRequestError
└── proxy.ts                     # x-request-id, optional CORS (Edge, Next 16)
```

Supporting files: `drizzle/` (versioned migrations), `scripts/` (migration runner, storage backfill), `Dockerfile`, `docker-entrypoint.sh`.

## Services

| Service | File | Responsibility |
|---------|------|---------------|
| `WallpaperService` | `WallpaperService.ts` | Public wallpaper queries, search, related wallpapers |
| `UploadService` | `UploadService.ts` | Full upload pipeline (save → dedup → metadata → DB → thumbnails) |
| `GenerationService` | `GenerationService.ts` | AI wallpaper generation (delegates to AIProviderManager) |
| `ThumbnailService` | `ThumbnailService.ts` | Sharp-based 4-variant WebP generation |
| `JobQueueService` | `JobQueueService.ts` | DB-backed job queue with SKIP LOCKED |
| `DuplicateDetectionService` | `DuplicateDetectionService.ts` | SHA-256 + dHash perceptual comparison |
| `MetadataService` | `MetadataService.ts` | Color extraction, orientation, aspect ratio, resolution class |
| `ModerationService` | `ModerationService.ts` | Approve/reject/delete with audit logging |
| `SchedulerService` | `SchedulerService.ts` | Category-rotated daily AI generation + retention cleanup |
| `AnalyticsService` | `AnalyticsService.ts` | Fire-and-forget event recording, daily aggregation |
| `DownloadService` | `DownloadService.ts` | Rate-limited downloads with variant selection |
| `SeoService` | `SeoService.ts` | Meta tags, OpenGraph, Twitter card, JSON-LD |

Non-service singletons: `aiProviderManager` (AI failover + audit), `rateLimitService` (hybrid limiter), `storage` (provider instance), `monitoring`, `logger`.

## Database Schema

### Tables (13 total)

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `users` | User accounts | email, username, passwordHash, isAdmin |
| `wallpapers` | Wallpaper records | title, slug, status, imageUrl, dimensions, tags, variants, hashes, metrics |
| `categories` | Content categories | name, slug, icon, wallpaperCount |
| `collections` | User collections | name, slug, coverImage, userId |
| `collection_wallpapers` | M2M junction | collectionId, wallpaperId |
| `wallpaper_likes` | Like tracking | wallpaperId, visitorId |
| `search_logs` | Search history | query, results |
| `moderation_logs` | Moderation audit trail | wallpaperId, adminId, action, reason |
| `download_logs` | Download tracking | wallpaperId, userId, ipAddress |
| `analytics_events` | Time-series events | eventType, wallpaperId, userId, metadata |
| `job_queue` | Background job scheduling | jobType, status, payload, attempts |
| `ai_generation_logs` | AI provider audit | provider, model, status (success/error/fallback), durationMs, error |
| `rate_limit_events` | Rate-limit backstop | key, windowStart, count |

High-traffic access paths are indexed (wallpaper status/sort columns, exact + perceptual hashes, analytics type+time, job queue status+schedule, unique like pair).

### Wallpaper Status Values

`pending` → `approved` | `rejected` | `archived` | `deleted`

### Job Status Values

`pending` → `running` → `completed` | `failed`

## Upload Pipeline

```
Upload request
  → UploadService.handleUpload()
    → save file via StorageProvider
    → compute hashes (SHA-256 + dHash) via DuplicateDetectionService
    → check duplicates (exact hash first; bounded perceptual scan of recent 500)
    → extract metadata via MetadataService (colors, orientation, aspect ratio)
    → insert into database
    → schedule thumbnail generation via ThumbnailService (async)
    → increment user upload count
    → track analytics event
  → return wallpaper
```

## AI Generation Flow

```
Request → GenerationService → AIProviderManager.generate()
  → candidate providers in AI_PROVIDER_PRIORITY order (configured ones only)
  → per-provider retries with exponential backoff
  → log every attempt to ai_generation_logs (success / error / fallback)
  → aggregate AIProviderError if all fail
```

`getAvailableModels()` is driven by provider `isConfigured()` — the admin UI and scheduler see only what is actually enabled.

## Scheduled Jobs (SchedulerService)

`POST /api/admin/scheduler` runs the daily cycle: register `ai_generation` + `cleanup` handlers, enqueue generation jobs across categories (bounded by `AI_DAILY_LIMIT`), enqueue the retention-cleanup job, and drain the queue. The `cleanup` job deletes `analytics_events` > 180 days and `search_logs` > 90 days, and still runs when the daily AI budget is exhausted.

## Authentication Flow

1. User logs in with email + password
2. Server verifies credentials against bcrypt hash
3. Server creates an HMAC SHA256 signed payload: `base64(payload).base64(signature)`
4. Token stored in HttpOnly, SameSite=Lax, Secure (prod) cookie named `session`
5. Client reads auth state via `GET /api/auth/me` (cookie sent automatically)
6. No localStorage tokens, no Bearer headers, no forgeable Base64

## Performance

- **ISR** (`revalidate`) replaces `force-dynamic` on the homepage (5 min) and sitemap (4 h) — reads are cached, not per-request.
- **Single-round-trip pagination** — wallpapers and moderation lists use `count(*) OVER()` so no separate COUNT query.
- **Bounded duplicate scan** — perceptual checks limited to the 500 most recent uploads (indexed exact-hash first).
- **Parallelized homepage** — the 7 homepage queries run under `Promise.all`.
- **Pagination clamps** — `limit ∈ [1,100]`, `page ≥ 1` on list endpoints.

## Security

- Passwords: bcrypt with cost factor 10, minimum 12 characters
- Sessions: HMAC SHA256 signed, timing-safe comparison, `AUTH_SECRET` required
- Cookies: HttpOnly, SameSite=Lax, Secure in production
- Admin routes: all use `isAdminRequest()` helper (session verification + DB check)
- Bootstrap: one-time setup requires `x-bootstrap-secret` header
- Rate limiting: hybrid in-memory + DB across login, register, upload, download, like, admin writes, search, seed
- CSP + security headers (production only, via `next.config.ts`)
- CORS: only when `CORS_ALLOWED_ORIGINS` is set
- No hardcoded secrets — all via environment variables (validated by `src/lib/config.ts`)

## Observability

- JSON logs with `LOG_LEVEL` / `LOG_FORMAT`, `x-request-id` propagated from proxy
- `monitoring.reportError` facade (console today, Sentry-ready)
- `GET /api/health` — db, storage, aiProviders (config-based, `?deep=1` for live probes), config; 503 on hard failures
- `ai_generation_logs` — full provider usage/audit trail
- Request timing on hot GET routes via `after()`
