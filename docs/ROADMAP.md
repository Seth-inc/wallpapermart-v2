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

## Phase 3: Community & Social
- [ ] Email verification
- [ ] Password reset flow
- [ ] OAuth / social login (Google, GitHub)
- [ ] User profiles (follow, collections, stats)
- [ ] Comments on wallpapers
- [ ] User reputation / badges

## Phase 4: Platform Maturity
- [ ] Advanced analytics (time-on-page, user journeys)
- [ ] Image CDN optimization
- [ ] Payments / tipping for creators
- [ ] API rate limiting (public endpoints)
- [ ] CI/CD pipelines (GitHub Actions)
- [ ] Performance optimization (ISR tuning, caching)
- [ ] Accessibility audit
- [ ] PWA / offline support

## Phase 5: Enterprise Scale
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
