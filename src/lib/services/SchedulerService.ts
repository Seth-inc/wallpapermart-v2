import { db } from "@/db";
import { wallpapers, jobQueue, analyticsEvents, searchLogs } from "@/db/schema";
import { eq, and, sql, gte, like, lt } from "drizzle-orm";
import { generationService } from "@/lib/services/GenerationService";
import { jobQueueService } from "@/lib/services/JobQueueService";
import { DEFAULT_CATEGORIES } from "@/lib/seed-data";
import { logger } from "@/lib/monitoring/logger";
import type { AIModelName } from "@/lib/ai/types";

export interface ScheduleConfig {
  category: string;
  model: AIModelName;
  dailyLimit: number;
  style?: string;
  isActive: boolean;
}

export interface DailyCycleResult {
  scheduled: number;
  completed: number;
  failed: number;
}

export interface TodayStats {
  total: number;
  succeeded: number;
  failed: number;
  byCategory: Record<string, number>;
}

const DEFAULT_DAILY_LIMIT = 50;
const DEFAULT_CATEGORIES_ACTIVE = ["Abstract", "Nature", "Cities", "Space", "Dark", "Anime", "Gaming"];

// Retention windows for the daily cleanup job (days of history to keep).
const ANALYTICS_RETENTION_DAYS = 180;
const SEARCH_LOG_RETENTION_DAYS = 90;

/**
 * SchedulerService — manages daily AI wallpaper generation.
 *
 * Uses the JobQueueService for scheduling and retry, and the
 * GenerationService for actual image generation.
 */
export class SchedulerService {
  /**
   * Get the daily generation limit from env or default.
   */
  private getDailyLimit(): number {
    const envLimit = process.env.AI_DAILY_LIMIT;
    return envLimit ? parseInt(envLimit, 10) : DEFAULT_DAILY_LIMIT;
  }

  /**
   * Get active categories for scheduling.
   * Reads from environment or uses defaults.
   */
  private getActiveCategories(): string[] {
    const envCategories = process.env.AI_CATEGORIES;
    if (envCategories) {
      return envCategories.split(",").map((c) => c.trim()).filter(Boolean);
    }
    return DEFAULT_CATEGORIES_ACTIVE;
  }

  /**
   * Get the preferred model from env or default.
   */
  private getPreferredModel(): AIModelName {
    return (process.env.AI_MODEL as AIModelName) || "stable-diffusion-xl";
  }

  /**
   * Count how many AI wallpapers were generated today.
   */
  async getTodayCount(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(wallpapers)
      .where(
        and(
          eq(wallpapers.isAiGenerated, true),
          gte(wallpapers.createdAt, today),
        ),
      );

    return result?.count ?? 0;
  }

  /**
   * Get today's generation stats with breakdown by category.
   */
  async getTodayStats(): Promise<TodayStats> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Two parallel queries instead of three: total is derived from the
    // grouped rows (every AI wallpaper falls into exactly one category
    // group, including a NULL category group), and the failed-count runs
    // concurrently instead of sequentially after the count.
    const [byCategoryRows, failedResult] = await Promise.all([
      db
        .select({
          category: wallpapers.category,
          count: sql<number>`count(*)::int`,
        })
        .from(wallpapers)
        .where(
          and(
            eq(wallpapers.isAiGenerated, true),
            gte(wallpapers.createdAt, today),
          ),
        )
        .groupBy(wallpapers.category),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(jobQueue)
        .where(
          and(
            eq(jobQueue.jobType, "ai_generation"),
            eq(jobQueue.status, "failed"),
            gte(jobQueue.createdAt, today),
          ),
        ),
    ]);

    const byCategory: Record<string, number> = {};
    let total = 0;
    for (const row of byCategoryRows) {
      total += row.count;
      if (row.category) byCategory[row.category] = row.count;
    }

    return {
      total,
      succeeded: total,
      failed: failedResult[0]?.count ?? 0,
      byCategory,
    };
  }

  /**
   * Check if a generation would be a duplicate.
   * Compares the prompt to existing AI wallpapers to avoid
   * generating the same content repeatedly.
   */
  async isDuplicatePrompt(prompt: string): Promise<boolean> {
    // Use LIKE to check for similar prompts
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(wallpapers)
      .where(
        and(
          eq(wallpapers.isAiGenerated, true),
          like(wallpapers.aiPrompt ?? "", `%${prompt.slice(0, 50)}%`),
        ),
      );

    return (result?.count ?? 0) > 0;
  }

  /**
   * Register the daily retention-cleanup handler.
   *
   * Deletes analytics events and search logs past their retention windows.
   * Runs as a normal queue job so failures are retried by JobQueueService.
   */
  private registerCleanupHandler(): void {
    jobQueueService.registerHandler("cleanup", async () => {
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;

      const [analyticsResult, searchResult] = await Promise.all([
        db
          .delete(analyticsEvents)
          .where(lt(analyticsEvents.createdAt, new Date(now - ANALYTICS_RETENTION_DAYS * dayMs))),
        db
          .delete(searchLogs)
          .where(lt(searchLogs.createdAt, new Date(now - SEARCH_LOG_RETENTION_DAYS * dayMs))),
      ]);

      logger.info("retention_cleanup_complete", {
        analyticsEventsDeleted: analyticsResult.rowCount ?? 0,
        searchLogsDeleted: searchResult.rowCount ?? 0,
      });
    });
  }

  /**
   * Register job handlers and enqueue the daily generation cycle.
   *
   * This registers the "ai_generation" and "cleanup" handlers with
   * JobQueueService, enqueues a retention-cleanup job, and enqueues
   * generation jobs for each active category.
   */
  async runDailyCycle(): Promise<DailyCycleResult> {
    // Register + enqueue the retention cleanup (independent of the AI budget).
    this.registerCleanupHandler();
    await jobQueueService.enqueue("cleanup", {});

    // Register the AI generation handler
    jobQueueService.registerHandler("ai_generation", async (job) => {
      const payload = job.payload as {
        category: string;
        model: AIModelName;
        style?: string;
        prompt?: string;
      };

      const result = await generationService.generate({
        model: payload.model,
        category: payload.category,
        style: payload.style,
        count: 1,
      });

      if (!result.success) {
        // Cross-provider failover happens inside AIProviderManager; this
        // handler only reports the final outcome so JobQueueService can retry.
        throw new Error(`Generation failed for ${payload.category}: ${result.error}`);
      }
    });

    const todayCount = await this.getTodayCount();
    const dailyLimit = this.getDailyLimit();
    const slotsAvailable = Math.max(0, dailyLimit - todayCount);

    let scheduled = 0;

    // When the daily AI budget is exhausted, skip enqueueing generation jobs
    // but still run processAll() so the cleanup job is handled.
    if (slotsAvailable > 0) {
      const categories = this.getActiveCategories();
      const model = this.getPreferredModel();

      // Distribute available slots across categories
      const perCategory = Math.max(1, Math.floor(slotsAvailable / categories.length));

      for (const category of categories) {
        for (let i = 0; i < perCategory && scheduled < slotsAvailable; i++) {
          await jobQueueService.enqueue("ai_generation", {
            category,
            model,
          });
          scheduled++;
        }
      }
    }

    // Process the queued jobs (cleanup first, then any generation jobs).
    const result = await jobQueueService.processAll();

    return {
      scheduled,
      completed: result.processed,
      failed: result.failed,
    };
  }

  /**
   * Get queue status for the admin display.
   */
  async getQueueStatus(): Promise<{
    pending: number;
    running: number;
    completed: number;
    failed: number;
  }> {
    const status = await jobQueueService.getStatus();
    return {
      pending: status.pending ?? 0,
      running: status.running ?? 0,
      completed: status.completed ?? 0,
      failed: status.failed ?? 0,
    };
  }
}

/** Singleton export */
export const schedulerService = new SchedulerService();
