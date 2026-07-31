/**
 * One-time backfill: rewrite stored image URLs after switching from local
 * storage to cloud (R2) storage.
 *
 * Existing wallpapers hold local URLs (`/uploads/...`). This rewrites them to
 * `${R2_PUBLIC_BASE_URL}/uploads/...`. It is idempotent: rows already pointing
 * at the base URL are skipped, so re-running is safe.
 *
 * Usage:
 *   R2_PUBLIC_BASE_URL=https://cdn.example.com node scripts/backfill-storage-urls.mjs
 *   (DATABASE_URL must also be set)
 */
import { Pool } from "pg";

const baseUrl = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/$/, "");
if (!baseUrl) {
  console.error("R2_PUBLIC_BASE_URL is required to backfill storage URLs.");
  process.exit(1);
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is required.");
  process.exit(1);
}

/** URL columns on wallpapers that may still hold local `/uploads/...` paths. */
const URL_COLUMNS = ["image_url", "thumbnail_url", "preview_url", "mobile_url", "desktop_url"];

const pool = new Pool({ connectionString: databaseUrl, max: 2 });

try {
  for (const col of URL_COLUMNS) {
    const { rowCount } = await pool.query(
      `UPDATE wallpapers
       SET ${col} = $1 || ${col}
       WHERE ${col} LIKE '/uploads/%'
         AND ${col} NOT LIKE $2 || '%'`,
      [baseUrl, `${baseUrl}/`],
    );
    console.log(`${col}: ${rowCount ?? 0} row(s) updated`);
  }
  console.log("Backfill complete.");
} finally {
  await pool.end();
}
