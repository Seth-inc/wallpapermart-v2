# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

WallpaperMart is a free, AI-powered wallpaper platform. Next.js 16 (App Router) + TypeScript 5.9 + Tailwind CSS 4 + PostgreSQL (Drizzle ORM). More detail lives in `docs/` — `ARCHITECTURE.md`, `ENV_VARS.md`, `OPERATIONS.md`, `DEPLOYMENT.md`, `LAUNCH_CHECKLIST.md`.

## Commands

```sh
npm run dev          # dev server (Next 16, Turbopack)
npm run build        # production build (output: standalone)
npm run start        # run the production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
```

Database (Drizzle Kit; `push`/`migrate`/`studio` need `DATABASE_URL`):

```sh
npm run db:generate    # create a new migration from src/db/schema.ts
npm run db:migrate     # apply via drizzle-kit
npm run db:migrate:node # plain-JS migrator used at deploy time (no drizzle-kit, works in standalone bundle)
npm run db:push        # push schema without a migration file
npm run db:studio      # Drizzle Studio UI
```

Misc: `node scripts/backfill-storage-urls.mjs` rewrites stored image URLs after a storage-provider switch.

**There is no test suite configured** — verification is `lint` + `typecheck` + `build`.

## Architecture

Layering is strict: **API routes → services → provider abstractions → Drizzle queries**.

- **API routes** (`src/app/api/**/route.ts`) are thin — parse requests, call a service, return JSON. No business logic.
- **Services** (`src/lib/services/`) hold all business logic, one domain per service, exported as singletons: `export const wallpaperService = new WallpaperService()`. Full list in `docs/ARCHITECTURE.md`.
- **AI** (`src/lib/ai/`) — `AIProviderManager` owns provider selection, failover, retry/backoff, and audit logging to `ai_generation_logs`. Services never pick a provider. Providers (`stability`, `replicate`, `fal`, `huggingface`, `together`) implement `AIProvider`; `getAvailableModels()` is driven by `isConfigured()` so admin UI and scheduler only see enabled providers.
- **Storage** (`src/lib/storage/`) — `StorageProvider` interface with `LocalStorageProvider` and `R2Provider`, chosen by `STORAGE_PROVIDER`. Production must use R2 (Vercel's filesystem is ephemeral).
- **Rate limiting** (`src/lib/rate-limit/`) — hybrid in-memory sliding window + DB backstop. Routes wrap handlers: `export const POST = withRateLimit("route-name", handler)`.
- **Config & health** — `src/lib/config.ts` validates env at startup (called from `src/lib/instrumentation.ts`); `GET /api/health` reports db/storage/aiProviders/config, 503 on hard failures. Required vars fail hard; optional integrations (Google OAuth, Resend, AI provider keys) emit startup warnings and degrade gracefully instead of blocking boot. Observability is a JSON logger + `monitoring.reportError` facade (console today, Sentry-ready); `x-request-id` is set in the Edge proxy (`src/proxy.ts`, Next 16).
- **DB access** — `src/db/schema.ts` holds the Drizzle schema (14 tables). `src/db/index.ts` exports a **lazy `db` proxy**: the pg pool is created on first query, so `import { db } from "@/db"` never throws at import time.

### Key flows

- **Upload** — `POST /api/wallpapers` (multipart, authed) → `UploadService.handleUpload`: storage save → SHA-256 + dHash hashing → duplicate check (exact hash first; perceptual scan bounded to 500 most recent uploads) → metadata (colors, orientation, aspect) → DB insert → async thumbnail generation → analytics.
- **AI generation** — `GenerationService` → `AIProviderManager.generate()` in `AI_PROVIDER_PRIORITY` order with per-provider retries and exponential backoff; every attempt logged (success/error/fallback).
- **Scheduler** — `GET /api/admin/scheduler` is invoked daily by the Vercel cron (`vercel.json`); the route runs the cycle when it sees the `x-vercel-cron-schedule` header, and it registers `ai_generation` (up to `AI_DAILY_LIMIT` across active categories) + `cleanup` (retention: analytics >180d, search_logs >90d) jobs then drains the DB-backed job queue (`SKIP LOCKED`). Auth is `isCronOrAdminRequest()` — either `Authorization: Bearer <CRON_SECRET>` (timing-safe) or an admin session cookie.
- **Auth** — three layers. (1) **Sessions**: custom HMAC-SHA256 signed cookie named `session` (`__Host-session` in prod; HttpOnly, SameSite=Lax, Secure in prod); `createSession`/`getSession` in `src/lib/session.ts`; admin routes guarded by `isAdminRequest()`. (2) **Google OAuth 2.0** (authorization-code + PKCE): `/api/auth/google` sets short-lived HttpOnly `state`/`code_verifier` cookies then redirects; `/api/auth/google/callback` verifies state, exchanges the code, and `userService.findOrCreateGoogleUser` upserts — by `googleId`, or links the Google ID to an existing password account with the same email (verifying it), or creates a fresh account. (3) **Email verification**: `users.emailVerified` (false for new registrations) + a one-time token (24h expiry, constant-time compare) delivered via Resend HTTP API (`EmailService`); `/verify-email` page redeems it. Google-only accounts have `passwordHash: null` — login/password/email/account routes guard that with clear errors. **Password reset** is a fourth flow: `POST /api/auth/forgot-password` (anti-enumeration — generic response whether or not the email exists; Google-only accounts are skipped) generates a one-time token (1h expiry, constant-time compare), `POST /api/auth/reset-password` sets a new hash (min 12 chars) and destroys the session cookie. Unconfigured OAuth/Resend degrades gracefully: Google buttons redirect to `/login?error=oauth`, and verification/reset links log to the server console in dev mode instead of sending.

## Design system (Phase 5)

Dark-only theme configured CSS-first in `src/app/globals.css` via Tailwind v4 `@theme` tokens. **Use the semantic tokens, never raw hex or old Tailwind palette names.**

- **Colors** — `bg` `#050506` · `surface` `#0d0d12` · `raised` `#15151c` · `overlay` `#101015` · `line` `rgba(255,255,255,.08)` · `line-strong` `.16` · `fg` `#fafafa` · `fg-secondary` `#a1a1aa` · `fg-muted` `#71717a` · `fg-faint` `#52525b` · `accent` `#8ab4ff` (ice-blue, `accent-strong`/`accent-dim` variants) · `danger` `#f87171` · `success` `#34d399` · `warning` `#fbbf24`. Tokens compile to utilities: `bg-surface`, `text-fg-muted`, `border-line`, `text-accent`, etc. Use `bg-*/25`-style alpha tints for status/icon tiles.
- **CRITICAL v4 gotcha** — `bg-dark-*` / `text-dark-*` classes compile to nothing under v4 tokens (silently no-op). Do not use them. `bg-white/5`, `bg-white/10`, `border-white/*` are valid translucent utilities used intentionally for hover overlays and gradient-backed areas. `text-white` is only correct on colored backgrounds; `.btn-primary` deliberately sets `color: #0a0a0b` (dark text on light pill).
- **Component classes** (in globals.css) — `.glass` / `.glass-strong` (panels & modals), `.btn-primary` / `.btn-ghost`, `.card-hover`, `.masonry-grid` / `.masonry-item` (wallpaper grids), `.reveal` (scroll reveal), `.eyebrow`, `.spec`, `.display`, `.hero`, `.glow`.
- **Radii** — `rounded-card` 1.25rem, `rounded-panel` 1.75rem. Fonts: Inter (body) + JetBrains Mono (labels/data).
- **Established patterns** — page headers use an icon tile `w-12 h-12 rounded-card bg-surface border border-line` with a `text-accent` lucide icon + `text-2xl font-semibold tracking-tight text-fg` title. Forms use per-file constants `labelClass` (uppercase mono micro-label), `inputClass` (`rounded-card bg-raised border border-line-strong`), `hintClass`. Primary buttons: `btn-primary px-6 py-3 rounded-full text-white font-medium` (note: component color wins over the utility — see gotcha). Secondary: `rounded-full bg-raised border border-line-strong text-fg-secondary hover:bg-overlay`. Status badges: `bg-success/20 text-success`, `bg-warning/20 text-warning`, `bg-danger/20 text-danger`. Modals: `glass-strong rounded-panel p-6`. Loading: `animate-spin w-8 h-8 border-2 border-line-strong border-t-transparent rounded-full`.
- **Reduced motion** — `@media (prefers-reduced-motion: reduce)` in globals.css kills animations/transitions/reveal and sets `scroll-behavior: auto`. Focus-visible ring is `outline: 2px solid var(--color-accent)`.

## Non-obvious things

- **The bootstrap endpoint is `POST /api/seed`, not `/api/bootstrap`.** It requires an `x-bootstrap-secret` header matching `BOOTSTRAP_SECRET` (constant-time compare), creates the first admin from `BOOTSTRAP_ADMIN_*` env vars, and seeds default categories (409 if an admin already exists).
- **Migrations are forward-only** and run at deploy time (`npm run db:migrate:node`), never at request time. Rollback = restore a pre-migration DB backup + redeploy the old image. `drizzle.config.ts` omits `dbCredentials` when `DATABASE_URL` is unset so `generate` works in CI without a database.
- **Wallpaper lifecycle**: `status` is `pending` → `approved` | `rejected` | `archived` | `deleted`.
- **CSP is production-only** (`next.config.ts`) with `script-src 'unsafe-inline'` — a documented tradeoff. `next/image` `remotePatterns` are derived from `R2_PUBLIC_BASE_URL` at config load, so changing it needs a restart/rebuild.
- **ISR instead of `force-dynamic`**: homepage revalidates every 5 min, sitemap every 4 h. Reads are cached, not per-request. List endpoints clamp `limit ∈ [1,100]`, `page ≥ 1`, and use `count(*) OVER()` to avoid a separate COUNT query.
- **Collections are addressed by `slug`, not `id`** (`/api/collections/[slug]/...`) — the older `[id]` routes were removed.
- Public uploads are content-addressed (UUID filenames) and served from `/uploads/` with immutable cache headers.
