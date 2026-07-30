# Changelog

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
