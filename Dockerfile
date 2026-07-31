# syntax=docker/dockerfile:1

# Multi-stage production image for WallpaperMart.
#
# next.config.ts sets `output: "standalone"`, so `next build` emits a
# self-contained server (.next/standalone) with traced dependencies —
# this image copies that bundle plus the migration files and runs
# `docker-entrypoint.sh` (migrate, then start).

# ---- Base ----
FROM node:22-alpine AS base
WORKDIR /app

# ---- Dependencies ----
FROM base AS deps
# Some native deps (sharp et al.) want libc6-compat on Alpine.
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# ---- Build ----
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Build does not need DATABASE_URL: instrumentation skips config validation
# during `next build` (see src/instrumentation.ts).
RUN npm run build

# ---- Runner ----
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Run the standalone server as an unprivileged user.
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Standalone bundle + static assets.
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Migrations run from this image (plain-JS migrator, no CLI or TS build).
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/scripts/run-migrations.mjs ./scripts/run-migrations.mjs

# Entrypoint that migrates then starts the server.
COPY --from=builder /app/docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh \
  # Local storage writes to public/uploads; pre-create it so a named-volume
  # mount inherits nextjs ownership. R2 deployments don't need it.
  && mkdir -p public/uploads \
  && chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
