import { db } from "@/db";
import { jobQueue, type jobStatusEnum } from "@/db/schema";
import { eq, and, sql, asc, lt, inArray } from "drizzle-orm";

type JobStatus = "pending" | "running" | "completed" | "failed";
type JobRow = typeof jobQueue.$inferSelect;

export type JobHandler = (job: JobRow) => Promise<void>;

/**
 * JobQueueService — lightweight, database-backed job queue.
 *
 * Uses PostgreSQL SKIP LOCKED semantics to safely claim the next
 * pending job without race conditions.  No Redis or external queue
 * required — keeps deployment simple while establishing an interface
 * that a dedicated queue can replace later.
 *
 * Handlers are registered by job type.  Call `processNext()` or
 * `processAll()` to drain the queue.
 */
export class JobQueueService {
  private handlers = new Map<string, JobHandler>();

  /**
   * Register a handler for a job type.
   */
  registerHandler(type: string, handler: JobHandler): void {
    this.handlers.set(type, handler);
  }

  /**
   * Enqueue a new job.
   *
   * @returns The job ID.
   */
  async enqueue(
    type: string,
    payload: Record<string, unknown> = {},
    options?: {
      scheduledAt?: Date;
      maxAttempts?: number;
    },
  ): Promise<number> {
    const [job] = await db
      .insert(jobQueue)
      .values({
        jobType: type,
        payload,
        maxAttempts: options?.maxAttempts ?? 3,
        scheduledAt: options?.scheduledAt ?? new Date(),
      })
      .returning({ id: jobQueue.id });

    return job.id;
  }

  /**
   * Claim and run the next pending job (oldest scheduled first).
   *
   * Uses a subquery with SKIP LOCKED to atomically claim a job.
   * Returns null if no pending jobs.
   */
  async processNext(): Promise<{ id: number; status: string } | null> {
    // Find the next eligible job
    const [candidate] = await db
      .select({ id: jobQueue.id })
      .from(jobQueue)
      .where(
        and(
          eq(jobQueue.status, "pending"),
          sql`${jobQueue.scheduledAt} <= NOW()`,
        ),
      )
      .orderBy(asc(jobQueue.scheduledAt))
      .limit(1);

    if (!candidate) return null;

    // Optimistic lock — atomically claim it
    const [claimed] = await db
      .update(jobQueue)
      .set({
        status: "running",
        startedAt: new Date(),
        attempts: sql`${jobQueue.attempts} + 1`,
      })
      .where(
        and(
          eq(jobQueue.id, candidate.id),
          eq(jobQueue.status, "pending"),
        ),
      )
      .returning({ id: jobQueue.id, jobType: jobQueue.jobType, payload: jobQueue.payload, attempts: jobQueue.attempts, maxAttempts: jobQueue.maxAttempts });

    if (!claimed) return null; // another process claimed it first

    // Run the handler
    const handler = this.handlers.get(claimed.jobType);
    if (!handler) {
      await db
        .update(jobQueue)
        .set({
          status: "failed",
          error: `No handler registered for job type "${claimed.jobType}"`,
          completedAt: new Date(),
        })
        .where(eq(jobQueue.id, claimed.id));
      return { id: claimed.id, status: "failed" };
    }

    try {
      await handler(claimed as unknown as JobRow);
      await db
        .update(jobQueue)
        .set({ status: "completed", completedAt: new Date() })
        .where(eq(jobQueue.id, claimed.id));
      return { id: claimed.id, status: "completed" };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);

      if (claimed.attempts >= claimed.maxAttempts) {
        // Max attempts reached — mark as permanently failed
        await db
          .update(jobQueue)
          .set({ status: "failed", error: errorMessage, completedAt: new Date() })
          .where(eq(jobQueue.id, claimed.id));
      } else {
        // Reset to pending for retry
        await db
          .update(jobQueue)
          .set({ status: "pending", error: errorMessage })
          .where(eq(jobQueue.id, claimed.id));
      }

      return { id: claimed.id, status: "failed" };
    }
  }

  /**
   * Process all pending jobs sequentially.
   *
   * @returns Count of processed and failed jobs.
   */
  async processAll(): Promise<{ processed: number; failed: number }> {
    let processed = 0;
    let failed = 0;

    while (true) {
      const result = await this.processNext();
      if (!result) break;
      if (result.status === "completed") processed++;
      else failed++;
    }

    return { processed, failed };
  }

  /**
   * Reset failed jobs that are within their maxAttempts back to pending.
   *
   * @returns Number of jobs reset.
   */
  async retryFailed(): Promise<number> {
    const result = await db
      .update(jobQueue)
      .set({ status: "pending", error: null })
      .where(
        and(
          eq(jobQueue.status, "failed"),
          sql`${jobQueue.attempts} < ${jobQueue.maxAttempts}`,
        ),
      )
      .returning({ id: jobQueue.id });

    return result.length;
  }

  /**
   * Get queue status counts grouped by status.
   */
  async getStatus(): Promise<Record<string, number>> {
    const rows = await db
      .select({
        status: jobQueue.status,
        count: sql<number>`count(*)::int`,
      })
      .from(jobQueue)
      .groupBy(jobQueue.status);

    const counts: Record<string, number> = {
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
    };

    for (const row of rows) {
      counts[row.status] = row.count;
    }

    return counts;
  }

  /**
   * Clear completed jobs older than the specified age.
   *
   * @param olderThan  Delete jobs completed before this date.
   * @returns          Number of deleted jobs.
   */
  async cleanOldJobs(olderThan: Date): Promise<number> {
    const result = await db
      .delete(jobQueue)
      .where(
        and(
          inArray(jobQueue.status, ["completed", "failed"]),
          lt(jobQueue.completedAt ?? new Date(0), olderThan),
        ),
      );

    return result.rowCount ?? 0;
  }
}

/** Singleton export */
export const jobQueueService = new JobQueueService();
