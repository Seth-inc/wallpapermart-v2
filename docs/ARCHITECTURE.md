# WallpaperMart — Architecture

## Overview

WallpaperMart is a free, AI-powered wallpaper platform built with Next.js 16 (App Router), PostgreSQL (via Drizzle ORM), and Tailwind CSS 4. The application allows users to browse, search, download, and upload wallpapers.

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

## Architecture Pattern

```
API Routes → Services → Storage Provider → Database
```

- **API routes** are thin — parse requests, call services, return responses
- **Services** contain all business logic — one domain per service
- **Storage Provider** abstracts file I/O (local / R2 / S3)
- **Database** accessed exclusively through Drizzle ORM queries

All services use the **singleton export pattern**:
```ts
export const serviceName = new ServiceName();
```

## Directory Structure

```
src/
├── app/                         # Next.js App Router
│   ├── admin/                   # Admin dashboard
│   │   ├── page.tsx             # Dashboard + moderation UI
│   │   └── ScheduleTab.tsx      # Scheduler controls tab
│   ├── api/                     # API routes
│   │   ├── admin/               # Admin-only endpoints
│   │   │   ├── analytics/       # Analytics data
│   │   │   ├── generate/        # AI generation
│   │   │   ├── jobs/            # Job queue management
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
│   ├── AuthProvider.tsx         # Client-side auth context
│   ├── Navbar.tsx               # Navigation
│   ├── Footer.tsx               # Footer
│   ├── WallpaperCard.tsx        # Individual wallpaper display
│   ├── WallpaperGrid.tsx        # Grid layout for wallpapers
│   ├── DownloadModal.tsx        # Download dialog
│   └── Sidebar.tsx              # Category sidebar
├── db/
│   ├── index.ts                 # Connection pool (lazy proxy)
│   └── schema.ts                # Drizzle schema (11 tables)
└── lib/
    ├── services/                # Business logic layer
    │   ├── AnalyticsService.ts  # Event tracking + aggregation
    │   ├── DownloadService.ts   # Download tracking + rate limiting
    │   ├── DuplicateDetectionService.ts  # Image hash comparison
    │   ├── GenerationService.ts # AI wallpaper generation
    │   ├── JobQueueService.ts   # Database-backed job scheduling
    │   ├── MetadataService.ts   # Image metadata extraction
    │   ├── ModerationService.ts # Admin moderation + audit
    │   ├── SchedulerService.ts  # Daily generation scheduling
    │   ├── SeoService.ts        # SEO metadata generation
    │   ├── ThumbnailService.ts  # Image variant generation
    │   ├── UploadService.ts     # Upload pipeline
    │   └── WallpaperService.ts  # Wallpaper queries
    ├── storage/                 # File I/O abstraction
    │   ├── index.ts             # Provider factory
    │   ├── types.ts             # StorageProvider interface
    │   └── LocalStorageProvider.ts  # Local filesystem implementation
    ├── admin.ts                 # Admin request verification
    ├── session.ts               # HMAC SHA256 session management
    └── seed-data.ts             # Default categories
```

## Services

| Service | File | Responsibility |
|---------|------|---------------|
| `WallpaperService` | `WallpaperService.ts` | Public wallpaper queries, search, related wallpapers |
| `UploadService` | `UploadService.ts` | Full upload pipeline (save → dedup → metadata → DB → thumbnails) |
| `GenerationService` | `GenerationService.ts` | AI wallpaper generation (Stability AI + Replicate) |
| `ThumbnailService` | `ThumbnailService.ts` | Sharp-based 4-variant WebP generation |
| `JobQueueService` | `JobQueueService.ts` | DB-backed job queue with optimistic locking |
| `DuplicateDetectionService` | `DuplicateDetectionService.ts` | SHA-256 + dHash perceptual comparison |
| `MetadataService` | `MetadataService.ts` | Color extraction, orientation, aspect ratio, resolution class |
| `ModerationService` | `ModerationService.ts` | Approve/reject/delete with audit logging |
| `SchedulerService` | `SchedulerService.ts` | Category-rotated daily AI generation |
| `AnalyticsService` | `AnalyticsService.ts` | Fire-and-forget event recording, daily aggregation |
| `DownloadService` | `DownloadService.ts` | Rate-limited downloads with variant selection |
| `SeoService` | `SeoService.ts` | Meta tags, OpenGraph, Twitter card, JSON-LD |

## Database Schema

### Tables (11 total)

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
    → check duplicates (≥90% reject, 75-90% flag)
    → extract metadata via MetadataService (colors, orientation, aspect ratio)
    → insert into database
    → schedule thumbnail generation via ThumbnailService (async)
    → increment user upload count
    → track analytics event
  → return wallpaper
```

## Authentication Flow

1. User logs in with email + password
2. Server verifies credentials against bcrypt hash
3. Server creates an HMAC SHA256 signed payload: `base64(payload).base64(signature)`
4. Token stored in HttpOnly, SameSite=Lax, Secure (prod) cookie named `session`
5. Client reads auth state via `GET /api/auth/me` (cookie sent automatically)
6. No localStorage tokens, no Bearer headers, no forgeable Base64

## Security

- Passwords: bcrypt with cost factor 10, minimum 12 characters
- Sessions: HMAC SHA256 signed, timing-safe comparison, `AUTH_SECRET` required
- Cookies: HttpOnly (not readable by JS), SameSite=Lax, Secure in production
- Admin routes: all use `isAdminRequest()` helper (session verification + DB check)
- Bootstrap: one-time setup requires `x-bootstrap-secret` header
- No hardcoded secrets — all via environment variables
- Rate limiting: 30 downloads per 10 minutes per IP
