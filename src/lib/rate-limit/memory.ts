/**
 * In-memory fixed-window rate-limit counter — the fast path of the hybrid
 * limiter (Phase 3, Module E).
 *
 * Each key maps to a single window with an integer count. Entries are pruned
 * lazily once their window expires (periodic sweep on each increment). The
 * counter is intentionally per-server-instance: it short-circuits repeated
 * abuse without a DB round-trip, while the DB backstop (see ./db.ts) remains
 * the authoritative cross-instance count.
 */
interface WindowEntry {
  /** Window start as epoch seconds. */
  windowStart: number;
  /** Window length in seconds (rule-specific, so entries expire on schedule). */
  windowSeconds: number;
  count: number;
}

const windows = new Map<string, WindowEntry>();

/** Hard cap so a flood of distinct keys can't grow the map unbounded. */
const MAX_ENTRIES = 100_000;
const SWEEP_INTERVAL_MS = 60_000;
let lastSweep = Date.now();

function sweep(nowSec: number): void {
  if (nowSec * 1000 - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = nowSec * 1000;

  for (const [key, entry] of windows) {
    if (nowSec >= entry.windowStart + entry.windowSeconds) {
      windows.delete(key);
    }
  }

  // Safety valve: if a sweep can't keep up, drop everything (worst case one
  // window of limits resets — preferable to unbounded memory growth).
  if (windows.size > MAX_ENTRIES) {
    windows.clear();
  }
}

/**
 * Increment the counter for a key. Returns true when the request is within
 * the limit, false when it would exceed it.
 */
export function memoryIncrement(
  key: string,
  max: number,
  windowSeconds: number,
): boolean {
  const now = Math.floor(Date.now() / 1000);
  sweep(now);

  const entry = windows.get(key);
  if (!entry || now >= entry.windowStart + entry.windowSeconds) {
    windows.set(key, { windowStart: now, windowSeconds, count: 1 });
    return true;
  }

  entry.count += 1;
  return entry.count <= max;
}
