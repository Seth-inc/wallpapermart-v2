import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __wallpapermartDbPool?: Pool;
};

function getPool(): Pool {
  if (!globalForDb.__wallpapermartDbPool) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is required");
    }
    const poolMax = Number.parseInt(process.env.DATABASE_POOL_MAX ?? "10", 10);
    globalForDb.__wallpapermartDbPool = new Pool({
      connectionString: databaseUrl,
      ...(Number.isFinite(poolMax) && poolMax > 0 ? { max: poolMax } : {}),
    });
  }
  return globalForDb.__wallpapermartDbPool;
}

let _db: NodePgDatabase | null = null;

function getDb(): NodePgDatabase {
  if (!_db) {
    _db = drizzle(getPool()) as NodePgDatabase;
  }
  return _db;
}

/**
 * Lazy proxy for `db` — existing code can keep using `import { db } from "@/db"`.
 * Only throws DATABASE_URL error when a database method is first called, not at import time.
 */
export const db = new Proxy({} as NodePgDatabase, {
  get(_, prop: string | symbol) {
    return (getDb() as unknown as Record<string | symbol, unknown>)[prop];
  },
});
