import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { jobQueueService } from "@/lib/services/JobQueueService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * GET /api/admin/jobs
 *
 * Returns job queue status counts.
 */
export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const status = await jobQueueService.getStatus();
    return NextResponse.json(status);
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/jobs", requestId });
    return NextResponse.json({ error: "Failed to get queue status" }, { status: 500 });
  }
}

/**
 * POST /api/admin/jobs
 *
 * Process pending jobs or retry failed ones.
 * Body: { action: "process" | "retry" }
 */
async function postHandler(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action || "process";

    if (action === "process") {
      const result = await jobQueueService.processAll();
      return NextResponse.json({
        message: "Jobs processed",
        processed: result.processed,
        failed: result.failed,
      });
    }

    if (action === "retry") {
      const reset = await jobQueueService.retryFailed();
      return NextResponse.json({
        message: "Failed jobs reset",
        reset,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/jobs", requestId });
    return NextResponse.json({ error: "Failed to process jobs" }, { status: 500 });
  }
}

export const POST = withRateLimit("admin", postHandler);
