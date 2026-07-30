# WallpaperMart — Project Audit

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
| UI Icons | Lucide React |

## Architecture

### Directory Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/                # API routes
│   │   ├── admin/          # Admin-only endpoints
│   │   ├── auth/           # Authentication (login, register, me, logout)
│   │   ├── categories/     # Category listing
│   │   ├── collections/    # Collection listing
│   │   ├── health/         # Health check
│   │   ├── search/         # Search endpoint
│   │   ├── seed/           # Bootstrap (one-time setup)
│   │   ├── users/          # User profile
│   │   └── wallpapers/     # Wallpaper CRUD
│   ├── page.tsx            # Homepage (SSR with data)
│   ├── HomeClient.tsx       # Homepage client component
│   └── ...                 # Other pages
├── components/             # React components
│   ├── AppLayout.tsx
│   ├── AuthProvider.tsx    # Client-side auth context
│   ├── DownloadModal.tsx
│   ├── Footer.tsx
│   ├── Navbar.tsx
│   ├── Sidebar.tsx
│   ├── WallpaperCard.tsx
│   └── WallpaperGrid.tsx
├── db/                     # Database
│   ├── index.ts            # Connection pool
│   └── schema.ts           # Drizzle schema
└── lib/                    # Utilities
    ├── admin.ts            # Admin request verification
    ├── seed-data.ts        # Default categories
    └── session.ts          # Session creation/verification
```

### Authentication Flow

1. User logs in with email + password
2. Server verifies credentials against bcrypt hash
3. Server creates an HMAC SHA256 signed payload: `base64(payload).base64(signature)`
4. Token stored in HttpOnly, SameSite=Lax, Secure (prod) cookie named `session`
5. Client reads auth state via `GET /api/auth/me` (cookie sent automatically)
6. No localStorage tokens, no Bearer headers, no forgeable Base64

### Database Schema (Key Tables)

- **users** — id, email, username, passwordHash, displayName, isAdmin, totals
- **wallpapers** — id, title, slug, imageUrl, dimensions, status (default: pending), source, tags, colors, metrics
- **collections** — id, name, slug, coverImage, userId
- **collection_wallpapers** — collectionId, wallpaperId
- **wallpaper_likes** — wallpaperId, visitorId
- **categories** — id, name, slug, icon, wallpaperCount
- **search_logs** — query, results

### Security

- Passwords: bcrypt with cost factor 10, minimum 12 characters
- Sessions: HMAC SHA256 signed, timing-safe comparison, AUTH_SECRET required
- Cookies: HttpOnly (not readable by JS), SameSite=Lax, Secure in production
- Admin routes: all use `isAdminRequest()` helper (session verification + DB check)
- Bootstrap: one-time setup requires `x-bootstrap-secret` header matching `BOOTSTRAP_SECRET`
- No hardcoded secrets — all via environment variables
