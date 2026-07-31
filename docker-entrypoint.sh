#!/bin/sh
set -e

echo "[wallpapermart] Running database migrations..."
node scripts/run-migrations.mjs

echo "[wallpapermart] Starting server on 0.0.0.0:${PORT:-3000}..."
exec node server.js
