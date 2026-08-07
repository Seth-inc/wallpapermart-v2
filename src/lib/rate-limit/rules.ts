/**
 * Central rate-limit rule definitions (Phase 3, Module E).
 *
 * Every throttled endpoint declares its limits here so the numbers are
 * reviewable in one place and reusable across route handlers. The numeric
 * limits deliberately match the behaviour that already existed before the
 * hybrid limiter was introduced (e.g. downloads: 30 / 10 min).
 */
export interface RateLimitRule {
  /** Short identifier used in the rate-limit key (`rl:{key}:{identity}`). */
  key: string;
  /** Maximum number of requests allowed per window. */
  max: number;
  /** Window length in seconds. */
  windowSeconds: number;
  /** Skip the in-memory fast path and use only the DB backstop. */
  dbOnly?: boolean;
  /** Skip the DB backstop and use only the in-memory counter. */
  memoryOnly?: boolean;
}

export const RATE_LIMIT_RULES = {
  login: { key: "login", max: 10, windowSeconds: 15 * 60 },
  register: { key: "register", max: 5, windowSeconds: 60 * 60 },
  upload: { key: "upload", max: 10, windowSeconds: 60 * 60 },
  download: { key: "download", max: 30, windowSeconds: 10 * 60 },
  like: { key: "like", max: 60, windowSeconds: 10 * 60 },
  admin: { key: "admin", max: 30, windowSeconds: 60 },
  seed: { key: "seed", max: 5, windowSeconds: 60, dbOnly: true },
  search: { key: "search", max: 120, windowSeconds: 60, memoryOnly: true },
  // Sensitive account operations (password/email change, account deletion)
  // verify the current password, so throttle attempts like login.
  sensitive: { key: "sensitive", max: 10, windowSeconds: 15 * 60 },
  // Verification email requests — prevent spamming a mailbox.
  "verify-request": { key: "verify-request", max: 5, windowSeconds: 60 * 60 },
  // Forgot-password requests — limit mailbox spam and reset-token generation.
  "forgot-password": { key: "forgot-password", max: 5, windowSeconds: 60 * 60 },
  // Reset-password submissions — throttle brute-force attempts on a leaked token.
  "reset-password": { key: "reset-password", max: 5, windowSeconds: 60 * 60 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitRuleName = keyof typeof RATE_LIMIT_RULES;
