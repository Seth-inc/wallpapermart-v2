import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { schedulerService } from "@/lib/services/SchedulerService";

/**
 * GET /api/admin/scheduler
 *
 * Returns scheduler status and today's generation stats.
 */
export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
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
    console.error("Scheduler GET error:", error);
    return NextResponse.json({ error: "Failed to get scheduler status" }, { status: 500 });
  }
}

/**
 * POST /api/admin/scheduler
 *
 * Trigger the daily generation cycle or retry failed jobs.
 * Body: { action: "run-cycle" | "retry" }
 */
export async function POST(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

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
    console.error("Scheduler POST error:", error);
    return NextResponse.json({ error: "Failed to run scheduler" }, { status: 500 });
  }
}
