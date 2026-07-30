# Changelog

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
