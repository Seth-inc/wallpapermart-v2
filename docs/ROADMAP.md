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

## Phase 1: Upload & Media Pipeline
- [ ] Real image upload (not placeholder form)
- [ ] Image processing / resizing / thumbnail generation
- [ ] Cloud storage integration (R2, Vercel Blob, or S3)
- [ ] Background workers for processing

## Phase 2: AI Features
- [ ] AI wallpaper generation
- [ ] AI-powered search / recommendations
- [ ] NSFW detection
- [ ] Duplicate detection

## Phase 3: Community & Social
- [ ] Email verification
- [ ] Password reset flow
- [ ] OAuth / social login
- [ ] User profiles (follow, collections, stats)

## Phase 4: Platform Maturity
- [ ] Analytics dashboard
- [ ] SEO improvements
- [ ] Payments / tipping
- [ ] Rate limiting
- [ ] CI/CD pipelines
- [ ] Performance optimization

---

*See [PROJECT_AUDIT.md](./PROJECT_AUDIT.md) for current architecture.*
*See [CHANGELOG.md](./CHANGELOG.md) for release history.*
