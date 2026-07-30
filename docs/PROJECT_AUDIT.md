# WallpaperMart — Project Audit

## Overview

WallpaperMart is a free, AI-powered wallpaper platform built with Next.js 16 (App Router), PostgreSQL (via Drizzle ORM), and Tailwind CSS 4. The application allows users to browse, search, download, and upload wallpapers.

Phase 2 ("Production Operations & Content Pipeline") is complete — the marketplace now operates as a self-operating content system with automated quality checks, scheduled AI generation, analytics, and SEO.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5.9 |
| Styling | Tailwind CSS 4.1 |
| Database | PostgreSQL (via Drizzle ORM 0.45) |
| Auth | HMAC SHA256 signed sessions (HttpOnly cookies) |
| Password Hashing | bcryptjs |
| Image Processing | Sharp (thumbnails, metadata, hashing) |
| UI Icons | Lucide React |

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full architecture document.

### Key Patterns

- **Layer separation**: API routes → Services → Storage Provider → Database
- **Services** contain all business logic — one domain per service
- **Thin routes** parse/validate requests and delegate to services
- **StorageProvider** abstracts file I/O (local / R2 / S3 interchangeability)
- **Singleton export**: each service exports `export const svc = new ServiceClass()`
- **No direct `fs` access**: all file I/O through StorageProvider only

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
| `SchedulerService` | B | `SchedulerService.ts` | Daily AI generation |
| `AnalyticsService` | F | `AnalyticsService.ts` | Event tracking + trends |
| `DownloadService` | G | `DownloadService.ts` | Rate-limited downloads |
| `SeoService` | E | `SeoService.ts` | SEO metadata generation |

### Database Schema (11 tables)

Phase 2 added 4 new tables and extended the wallpapers table with 10+ new columns:

**Phase 1 tables (7):** users, wallpapers, collections, collection_wallpapers, wallpaper_likes, search_logs, categories

**Phase 2 additions to wallpapers:** previewUrl, mobileUrl, desktopUrl, dominantColors, orientation, aspectRatio, exactHash, perceptualHash, duplicateOf, duplicateConfidence, lastDownload

**Phase 2 new tables (4):** moderation_logs, download_logs, analytics_events, job_queue

### Security

- Passwords: bcrypt with cost factor 10, minimum 12 characters
- Sessions: HMAC SHA256 signed, timing-safe comparison, `AUTH_SECRET` required
- Cookies: HttpOnly (not readable by JS), SameSite=Lax, Secure in production
- Admin routes: all use `isAdminRequest()` helper
- Bootstrap: one-time setup requires `x-bootstrap-secret` header
- Rate limiting: 30 downloads per 10 minutes per IP
- No hardcoded secrets — all via environment variables

### Verification Status

- ✅ `npm run typecheck` — passes (0 errors)
- ✅ `npm run lint` — passes (0 errors, warnings are pre-existing)
- ✅ `npm run build` — passes (production build succeeds)
- ✅ No `fs` imports outside `src/lib/storage/`
- ✅ No duplicated business logic (all routes delegate to services)
- ✅ All new features use existing service pattern (singleton exports)
- ✅ Documentation updated (ARCHITECTURE.md, CHANGELOG.md, ROADMAP.md)

### Known Pre-existing Issues

- `src/app/upload/page.tsx:186` — uses `<img>` instead of `next/image` (lint warning)
- `src/components/DownloadModal.tsx:87` — uses `<img>` instead of `next/image` (lint warning)
