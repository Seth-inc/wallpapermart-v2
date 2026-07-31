/**
 * AIProviderManager — provider registry with priority-ordered failover.
 *
 * Owns the full generation lifecycle for a request:
 *   1. Pick the configured providers that serve the requested model, in
 *      `AI_PROVIDER_PRIORITY` order (default order otherwise).
 *   2. Try each provider with exponential-backoff retries (`AI_PROVIDER_RETRY_COUNT`,
 *      `AI_PROVIDER_RETRY_DELAY_MS`).
 *   3. Log every attempt to `ai_generation_logs` — success / error / fallback —
 *      so usage and provider reliability are auditable.
 *   4. If every provider fails, throw an aggregate `AIProviderError`.
 *
 * GenerationService and SchedulerService call `generate()` only; they never
 * choose or swap providers themselves.
 */
import { sql, desc, and, gte } from "drizzle-orm";
import { getConfig } from "@/lib/config";
import { db } from "@/db";
import { aiGenerationLogs } from "@/db/schema";
import { monitoring } from "@/lib/monitoring";
import type { AIModelName, AIProvider, GenerationRequest, GenerationResult, ProviderHealth } from "./types";
import { ALL_PROVIDERS } from "./providers/index";
import { effectiveProviderPriority } from "./config";

/** One logged generation attempt (persisted to ai_generation_logs). */
export interface ProviderAttempt {
  provider: string;
  status: "success" | "error" | "fallback";
  durationMs: number;
  error?: string;
}

/** Aggregate usage report over the last N days. */
export interface AiUsageReport {
  days: number;
  total: number;
  byStatus: Record<string, number>;
  byProvider: { provider: string; success: number; error: number; fallback: number }[];
  byModel: { model: string; count: number }[];
  recent: (typeof aiGenerationLogs.$inferSelect)[];
}

/** Raised when no configured provider can serve a model, or all attempts fail. */
export class AIProviderError extends Error {
  constructor(
    public readonly model: AIModelName,
    public readonly attempts: ProviderAttempt[],
    detail: string,
  ) {
    super(`All AI providers failed for model "${model}": ${detail}`);
    this.name = "AIProviderError";
  }
}

export class AIProviderManager {
  constructor(private readonly providers: AIProvider[] = ALL_PROVIDERS) {}

  /** Providers in priority order (unknown names in the env list are dropped). */
  private ordered(): AIProvider[] {
    const byName = new Map(this.providers.map((p) => [p.name, p]));
    const ordered = effectiveProviderPriority(getConfig().ai.providerPriority)
      .map((name) => byName.get(name))
      .filter((p): p is AIProvider => Boolean(p));
    for (const p of this.providers) {
      if (!ordered.includes(p)) ordered.push(p);
    }
    return ordered;
  }

  /** Configured providers that can serve `model`, in priority order. */
  private candidates(model: AIModelName): AIProvider[] {
    return this.ordered().filter((p) => p.models.includes(model) && p.isConfigured());
  }

  /**
   * Highest-priority configured provider for a model.
   * Kept for callers that need a single provider (e.g. status display).
   */
  getProvider(model: AIModelName): AIProvider {
    const provider = this.candidates(model)[0];
    if (!provider) {
      throw new AIProviderError(model, [], `no configured provider serves "${model}"`);
    }
    return provider;
  }

  /** All known models across providers, with provider-level availability. */
  getAvailableModels(): { model: AIModelName; provider: string; available: boolean }[] {
    return this.ordered().flatMap((p) =>
      p.models.map((model) => ({
        model,
        provider: p.name,
        available: p.isConfigured(),
      })),
    );
  }

  /**
   * Generate an image with failover across providers.
   *
   * Providers are tried in priority order. Within one provider, failures are
   * retried with exponential backoff. A success on the first provider is
   * logged as `success`; a success reached only after an earlier provider
   * failed is logged as `fallback`. Logging failures never break generation.
   */
  async generate(request: GenerationRequest): Promise<GenerationResult> {
    const candidates = this.candidates(request.model);
    if (candidates.length === 0) {
      const error = new AIProviderError(request.model, [], `no configured provider serves "${request.model}"`);
      monitoring.captureMessage(error.message, { route: "AIProviderManager.generate", model: request.model });
      throw error;
    }

    const attempts: ProviderAttempt[] = [];
    const { retryCount, retryDelayMs } = getConfig().ai;
    let priorProviderFailed = false;

    for (const provider of candidates) {
      for (let attempt = 0; attempt <= retryCount; attempt++) {
        const startedAt = Date.now();
        try {
          const result = await provider.generate(request);
          const durationMs = Date.now() - startedAt;
          const status = priorProviderFailed ? "fallback" : "success";
          attempts.push({ provider: provider.name, status, durationMs });
          await this.logAttempt({
            provider: provider.name,
            model: request.model,
            status,
            durationMs,
            prompt: request.prompt,
          });
          if (status === "fallback") {
            monitoring.captureMessage("AI provider fallback", {
              route: "AIProviderManager.generate",
              model: request.model,
              provider: provider.name,
            });
          }
          return result;
        } catch (error) {
          const durationMs = Date.now() - startedAt;
          const message = error instanceof Error ? error.message : String(error);
          attempts.push({ provider: provider.name, status: "error", durationMs, error: message });
          await this.logAttempt({
            provider: provider.name,
            model: request.model,
            status: "error",
            durationMs,
            error: message,
            prompt: request.prompt,
          });
          monitoring.reportError(error, {
            route: "AIProviderManager.generate",
            model: request.model,
            provider: provider.name,
            attempt,
          });

          if (attempt < retryCount) {
            await new Promise((r) => setTimeout(r, retryDelayMs * 2 ** attempt));
          }
        }
      }
      priorProviderFailed = true;
    }

    const detail = attempts.map((a) => `${a.provider}: ${a.error ?? a.status}`).join("; ");
    const error = new AIProviderError(request.model, attempts, detail);
    monitoring.reportError(error, { route: "AIProviderManager.generate", model: request.model });
    throw error;
  }

  /** Provider health snapshot. Deep mode runs live probes when available. */
  async getHealth(deep = false): Promise<ProviderHealth[]> {
    const health: ProviderHealth[] = [];
    for (const p of this.ordered()) {
      const configured = p.isConfigured();
      const entry: ProviderHealth = {
        name: p.name,
        configured,
        models: p.models,
        healthy: configured,
        checkedAt: new Date().toISOString(),
      };

      if (deep && p.healthCheck) {
        try {
          const probe = await p.healthCheck();
          entry.healthy = probe.healthy;
          if (probe.detail) entry.detail = probe.detail;
        } catch (error) {
          entry.healthy = false;
          entry.detail = error instanceof Error ? error.message : String(error);
        }
      }

      health.push(entry);
    }
    return health;
  }

  /** Aggregate generation usage from ai_generation_logs over the last N days. */
  async getUsage(rawDays = 7): Promise<AiUsageReport> {
    const days = Math.max(1, Math.min(90, Math.floor(rawDays)));
    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);
    const where = and(gte(aiGenerationLogs.createdAt, since));

    const [statusRows, providerRows, modelRows, recent] = await Promise.all([
      db
        .select({ status: aiGenerationLogs.status, count: sql<number>`count(*)::int` })
        .from(aiGenerationLogs)
        .where(where)
        .groupBy(aiGenerationLogs.status),
      db
        .select({
          provider: aiGenerationLogs.provider,
          status: aiGenerationLogs.status,
          count: sql<number>`count(*)::int`,
        })
        .from(aiGenerationLogs)
        .where(where)
        .groupBy(aiGenerationLogs.provider, aiGenerationLogs.status),
      db
        .select({ model: aiGenerationLogs.model, count: sql<number>`count(*)::int` })
        .from(aiGenerationLogs)
        .where(where)
        .groupBy(aiGenerationLogs.model),
      db
        .select()
        .from(aiGenerationLogs)
        .where(where)
        .orderBy(desc(aiGenerationLogs.createdAt))
        .limit(20),
    ]);

    const byStatus: Record<string, number> = {};
    let total = 0;
    for (const row of statusRows) {
      byStatus[row.status] = row.count;
      total += row.count;
    }

    const byProviderMap = new Map<string, { provider: string; success: number; error: number; fallback: number }>();
    for (const row of providerRows) {
      if (row.status !== "success" && row.status !== "error" && row.status !== "fallback") continue;
      const entry = byProviderMap.get(row.provider) ?? { provider: row.provider, success: 0, error: 0, fallback: 0 };
      entry[row.status] = row.count;
      byProviderMap.set(row.provider, entry);
    }

    return {
      days,
      total,
      byStatus,
      byProvider: [...byProviderMap.values()],
      byModel: modelRows.map((row) => ({ model: row.model, count: row.count })),
      recent,
    };
  }

  /** Persist one attempt to ai_generation_logs (best-effort, never throws). */
  private async logAttempt(entry: {
    provider: string;
    model: string;
    status: "success" | "error" | "fallback";
    durationMs: number;
    prompt?: string;
    error?: string;
  }): Promise<void> {
    try {
      await db.insert(aiGenerationLogs).values({
        provider: entry.provider,
        model: entry.model,
        status: entry.status,
        durationMs: entry.durationMs,
        prompt: entry.prompt ?? null,
        error: entry.error ?? null,
      });
    } catch (error) {
      monitoring.reportError(error, { route: "AIProviderManager.logAttempt" });
    }
  }
}

/** Singleton export. */
export const aiProviderManager = new AIProviderManager();
