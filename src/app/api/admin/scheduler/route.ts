import { NextRequest, NextResponse } from "next/server";
import { isCronOrAdminRequest } from "@/lib/admin";
import { schedulerService } from "@/lib/services/SchedulerService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * GET /api/admin/scheduler
 *
 * Two modes:
 * - Vercel cron invocation (`x-vercel-cron-schedule` header present, bearer
 *   secret matches): runs the daily generation/cleanup cycle.
 * - Authenticated admin: returns scheduler status and today's stats.
 */
export async function GET(req: NextRequest) {
  const isCron = req.headers.get("x-vercel-cron-schedule") !== null;
  const authorized = await isCronOrAdminRequest(req);
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  if (isCron) {
    try {
      const result = await schedulerService.runDailyCycle();
      return NextResponse.json({
        message: "Daily cycle completed",
        scheduled: result.scheduled,
        completed: result.completed,
        failed: result.failed,
      });
    } catch (error) {
      monitoring.reportError(error, { route: "/api/admin/scheduler/cron", requestId });
      return NextResponse.json({ error: "Failed to run scheduler" }, { status: 500 });
    }
  }

  try {
    const [stats, dailyCount, queueStatus] = await Promise.all([
      schedulerService.getTodayStats(),
      schedulerService.getTodayCount(),
      schedulerService.getQueueStatus(),
    ]);

    return NextResponse.json({
      dailyLimit: parseInt(process.env.AI_DAILY_LIMIT || "50"),
      todayGenerated: dailyCount,
      todayStats: stats,
      queueStatus,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/scheduler", requestId });
    return NextResponse.json({ error: "Failed to get scheduler status" }, { status: 500 });
  }
}

/**
 * POST /api/admin/scheduler
 *
 * Trigger the daily generation cycle or retry failed jobs.
 * Body: { action: "run-cycle" | "retry" }
 */
async function postHandler(req: NextRequest) {
  const authorized = await isCronOrAdminRequest(req);
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action || "run-cycle";

    if (action === "run-cycle") {
      const result = await schedulerService.runDailyCycle();
      return NextResponse.json({
        message: "Daily cycle completed",
        scheduled: result.scheduled,
        completed: result.completed,
        failed: result.failed,
      });
    }

    if (action === "retry") {
      const { jobQueueService } = await import("@/lib/services/JobQueueService");
      const reset = await jobQueueService.retryFailed();
      return NextResponse.json({ message: "Failed jobs reset", reset });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/scheduler", requestId });
    return NextResponse.json({ error: "Failed to run scheduler" }, { status: 500 });
  }
}

export const POST = withRateLimit("admin", postHandler);
