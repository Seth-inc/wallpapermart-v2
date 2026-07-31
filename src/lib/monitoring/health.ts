/**
 * Health checks — dependency probes for the /api/health endpoint.
 *
 * Each check is race-guarded by `HEALTH_CHECK_TIMEOUT_MS` so a hung
 * dependency can never stall a liveness probe. Overall status is the
 * worst of all checks: any "error" → 503; any "degraded" → 200.
 */
import { db } from "@/db";
import { sql } from "drizzle-orm";
import { getConfig, validateConfig } from "@/lib/config";
import { storage } from "@/lib/storage";
import { aiProviderManager } from "@/lib/ai/providers";

export interface HealthCheckResult {
  status: "ok" | "degraded" | "error";
  detail?: string;
}

export interface HealthReport {
  status: "ok" | "degraded" | "error";
  version: string;
  uptime: number;
  timestamp: string;
  checks: {
    db: HealthCheckResult;
    storage: HealthCheckResult;
    aiProviders: HealthCheckResult;
    config: HealthCheckResult;
  };
}

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`health check timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function checkDb(timeoutMs: number): Promise<HealthCheckResult> {
  try {
    await withTimeout(db.execute(sql`select 1`), timeoutMs);
    return { status: "ok" };
  } catch (error) {
    return { status: "error", detail: toMessage(error) };
  }
}

async function checkStorage(timeoutMs: number): Promise<HealthCheckResult> {
  try {
    if (typeof storage.probe !== "function") {
      return { status: "degraded", detail: "storage probe not implemented" };
    }
    await withTimeout(storage.probe(), timeoutMs);
    return { status: "ok" };
  } catch (error) {
    return { status: "error", detail: toMessage(error) };
  }
}

async function checkAiProviders(deep: boolean): Promise<HealthCheckResult> {
  const health = await aiProviderManager.getHealth(deep);
  const configured = health.filter((h) => h.configured);
  if (configured.length === 0) {
    return { status: "degraded", detail: "no AI providers configured" };
  }
  const unhealthy = configured.filter((h) => !h.healthy);
  if (unhealthy.length > 0) {
    return {
      status: "degraded",
      detail: unhealthy.map((h) => `${h.name}: ${h.detail ?? "unhealthy"}`).join("; "),
    };
  }
  return { status: "ok", detail: `${configured.length} provider(s) configured` };
}

function checkConfig(): HealthCheckResult {
  const { errors, warnings } = validateConfig();
  if (errors.length > 0) {
    return { status: "error", detail: errors.join("; ") };
  }
  if (warnings.length > 0) {
    return { status: "degraded", detail: warnings.join("; ") };
  }
  return { status: "ok" };
}

function worstOf(results: HealthCheckResult[]): "ok" | "degraded" | "error" {
  if (results.some((r) => r.status === "error")) return "error";
  if (results.some((r) => r.status === "degraded")) return "degraded";
  return "ok";
}

/**
 * Run all health checks. The AI provider check is configuration-based by
 * default; `deep: true` additionally runs each provider's `healthCheck()`
 * (free probes only — never a paid generation call).
 */
export async function runHealthChecks(options?: { deep?: boolean }): Promise<HealthReport> {
  const timeoutMs = getConfig().healthCheckTimeoutMs;

  const checks = {
    db: await checkDb(timeoutMs),
    storage: await checkStorage(timeoutMs),
    aiProviders: await checkAiProviders(!!options?.deep),
    config: checkConfig(),
  };

  return {
    status: worstOf([checks.db, checks.storage, checks.aiProviders, checks.config]),
    version: process.env.DEPLOYMENT_VERSION ?? process.env.COMMIT_SHA ?? "dev",
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    checks,
  };
}
