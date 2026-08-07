/**
 * Central, typed environment configuration + fail-fast startup validation.
 *
 * - `validateConfig()` returns a list of errors (hard failures) and warnings
 *   (soft issues). Safe to call anywhere, never throws by itself.
 * - `assertConfig()` throws if any hard errors exist — used by
 *   `instrumentation.ts` at startup and by health checks.
 * - `getConfig()` returns a typed, frozen snapshot computed on demand.
 *   It is intentionally NOT computed at import time so the module can be
 *   imported freely (and so the lazy DB proxy keeps working).
 */

import { AI_PROVIDER_NAMES } from "@/lib/ai/config";

export type StorageKind = "local" | "r2" | "s3";

export interface AppConfig {
  databaseUrl: string;
  authSecret: string;
  siteUrl: string;
  storage: {
    kind: StorageKind;
    r2: {
      accountId: string;
      accessKeyId: string;
      secretAccessKey: string;
      bucketName: string;
      publicBaseUrl?: string;
    };
  };
  ai: {
    providerPriority: string[];
    retryCount: number;
    retryDelayMs: number;
  };
  rateLimit: {
    memoryEnabled: boolean;
    dbEnabled: boolean;
  };
  corsAllowedOrigins: string[];
  logging: {
    level: string;
    format: string;
    errorReporter: string;
  };
  healthCheckTimeoutMs: number;
  poolMax: number;
}

/** Provider display names validated against AI_PROVIDER_PRIORITY. */
const KNOWN_AI_PROVIDERS = new Set<string>(AI_PROVIDER_NAMES);

const REQUIRED_R2_VARS = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
] as const;

const AI_KEY_VARS = [
  "STABILITY_API_KEY",
  "REPLICATE_API_KEY",
  "FAL_API_KEY",
  "HF_API_KEY",
  "TOGETHER_API_KEY",
] as const;

/** Numeric env vars validated with [min, max, default] bounds. */
const NUMERIC_VARS: Record<string, { min: number; max: number; fallback: number }> = {
  AI_DAILY_LIMIT: { min: 1, max: 10000, fallback: 50 },
  AI_PROVIDER_RETRY_COUNT: { min: 0, max: 10, fallback: 2 },
  AI_PROVIDER_RETRY_DELAY_MS: { min: 0, max: 60_000, fallback: 1000 },
  DATABASE_POOL_MAX: { min: 1, max: 100, fallback: 10 },
  HEALTH_CHECK_TIMEOUT_MS: { min: 100, max: 30_000, fallback: 3000 },
};

export interface ConfigValidation {
  errors: string[];
  warnings: string[];
}

function intFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : fallback;
}

function boolFromEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name];
  if (!raw) return fallback;
  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}

function listFromEnv(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Validate configuration. Returns errors (hard — app should not start)
 * and warnings (soft — degrade gracefully).
 */
export function validateConfig(): ConfigValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!process.env.DATABASE_URL) {
    errors.push("DATABASE_URL is required");
  }
  if (!process.env.AUTH_SECRET) {
    errors.push("AUTH_SECRET is required");
  }
  if (!process.env.NEXT_PUBLIC_SITE_URL) {
    warnings.push("NEXT_PUBLIC_SITE_URL is not set — falling back to the placeholder site URL");
  }

  const storageKind = (process.env.STORAGE_PROVIDER ?? "local").toLowerCase();
  if (!["local", "r2", "s3"].includes(storageKind)) {
    errors.push(`STORAGE_PROVIDER must be one of local, r2, s3 (got "${storageKind}")`);
  } else if (storageKind === "r2") {
    for (const v of REQUIRED_R2_VARS) {
      if (!process.env[v]) errors.push(`${v} is required when STORAGE_PROVIDER=r2`);
    }
    if (!process.env.R2_PUBLIC_BASE_URL) {
      warnings.push("R2_PUBLIC_BASE_URL is not set — getUrl() returns bare paths and health reports degraded storage");
    }
  }

  if (!AI_KEY_VARS.some((k) => process.env[k])) {
    warnings.push("No AI provider API keys configured — AI generation will be unavailable");
  }

  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (googleClientId && googleClientSecret) {
    // configured — no-op
  } else if (googleClientId || googleClientSecret) {
    warnings.push("Only one of GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET is set — Google sign-in is misconfigured");
  } else {
    warnings.push("Google sign-in is not configured — the Google buttons will redirect with an error");
  }

  if (!process.env.RESEND_API_KEY) {
    warnings.push("RESEND_API_KEY is not set — email verification links are logged to the server instead of sent");
  }

  if (!process.env.CRON_SECRET) {
    warnings.push("CRON_SECRET is not set — Vercel cron invocations for the daily scheduler will be rejected");
  }

  const priority = listFromEnv("AI_PROVIDER_PRIORITY");
  for (const name of priority) {
    if (!KNOWN_AI_PROVIDERS.has(name)) {
      warnings.push(`AI_PROVIDER_PRIORITY contains unknown provider "${name}"`);
    }
  }

  for (const [name, spec] of Object.entries(NUMERIC_VARS)) {
    const raw = process.env[name];
    if (!raw) continue;
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n < spec.min || n > spec.max) {
      errors.push(`${name} must be an integer between ${spec.min} and ${spec.max} (got "${raw}")`);
    }
  }

  return { errors, warnings };
}

/** Throw if any hard configuration errors exist. Used at startup / health. */
export function assertConfig(): void {
  const { errors } = validateConfig();
  if (errors.length > 0) {
    throw new Error(`Invalid configuration:\n- ${errors.join("\n- ")}`);
  }
}

/** Typed snapshot of the current configuration (computed on demand). */
export function getConfig(): AppConfig {
  const storageKind = (process.env.STORAGE_PROVIDER ?? "local").toLowerCase() as StorageKind;

  return {
    databaseUrl: process.env.DATABASE_URL ?? "",
    authSecret: process.env.AUTH_SECRET ?? "",
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://wallpapermart.com",
    storage: {
      kind: storageKind,
      r2: {
        accountId: process.env.R2_ACCOUNT_ID ?? "",
        accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
        bucketName: process.env.R2_BUCKET_NAME ?? "",
        publicBaseUrl: process.env.R2_PUBLIC_BASE_URL ?? undefined,
      },
    },
    ai: {
      providerPriority: listFromEnv("AI_PROVIDER_PRIORITY"),
      retryCount: intFromEnv("AI_PROVIDER_RETRY_COUNT", NUMERIC_VARS.AI_PROVIDER_RETRY_COUNT.fallback),
      retryDelayMs: intFromEnv("AI_PROVIDER_RETRY_DELAY_MS", NUMERIC_VARS.AI_PROVIDER_RETRY_DELAY_MS.fallback),
    },
    rateLimit: {
      memoryEnabled: boolFromEnv("RATE_LIMIT_MEMORY_ENABLED", true),
      dbEnabled: boolFromEnv("RATE_LIMIT_DB_ENABLED", true),
    },
    corsAllowedOrigins: listFromEnv("CORS_ALLOWED_ORIGINS"),
    logging: {
      level: process.env.LOG_LEVEL ?? "info",
      format: process.env.LOG_FORMAT ?? "json",
      errorReporter: process.env.ERROR_REPORTER ?? "console",
    },
    healthCheckTimeoutMs: intFromEnv("HEALTH_CHECK_TIMEOUT_MS", NUMERIC_VARS.HEALTH_CHECK_TIMEOUT_MS.fallback),
    poolMax: intFromEnv("DATABASE_POOL_MAX", NUMERIC_VARS.DATABASE_POOL_MAX.fallback),
  };
}
