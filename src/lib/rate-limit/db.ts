import { db } from "@/db";
import { rateLimitEvents } from "@/db/schema";
import { sql } from "drizzle-orm";

/**
 * DB rate-limit counter — the authoritative backstop of the hybrid limiter
 * (Phase 3, Module E).
 *
 * One row per (key, window_start) with an upserted count, so multiple server
 * instances share the same limit. Windows are aligned to the wall clock
 * (`windowStart` is floor-divisible by the window length) which also lets the
 * rows act as rolling rate-limit audit data.
 *
 * Throws on DB failure — callers decide whether to fail open or closed.
 */
export async function dbIncrement(
  key: string,
  max: number,
  windowSeconds: number,
): Promise<boolean> {
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);

  const [row] = await db
    .insert(rateLimitEvents)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimitEvents.key, rateLimitEvents.windowStart],
      set: {
        count: sql`${rateLimitEvents.count} + 1`,
        updatedAt: new Date(),
      },
    })
    .returning({ count: rateLimitEvents.count });

  return (row?.count ?? 1) <= max;
}
