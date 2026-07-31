/**
 * Runs drizzle migrations against DATABASE_URL.
 *
 * Used by the Docker entrypoint and the Vercel/CI release step so that
 * migrations run as a deploy-time step rather than at request time.
 * Plain JS (no drizzle-kit CLI) so it works inside the standalone bundle.
 */
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is required to run migrations.");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl, max: 2 });

try {
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  console.log("Migrations applied successfully.");
} catch (err) {
  console.error("Migration failed:", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
