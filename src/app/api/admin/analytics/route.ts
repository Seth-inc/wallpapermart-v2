import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { analyticsService } from "@/lib/services/AnalyticsService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/admin/analytics?days=7
 *
 * Returns aggregated analytics data for the admin dashboard.
 */
export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const { searchParams } = new URL(req.url);
    const days = parseInt(searchParams.get("days") || "7");

    const [dailyStats, mostViewed, mostDownloaded, moderationRates] = await Promise.all([
      analyticsService.getAllDailyStats(days),
      analyticsService.getMostViewed(days, 10),
      analyticsService.getMostDownloaded(days, 10),
      analyticsService.getModerationRates(days),
    ]);

    return NextResponse.json({
      dailyStats,
      mostViewed,
      mostDownloaded,
      moderationRates: {
        approved: moderationRates.approved,
        rejected: moderationRates.rejected,
        approvalRate: moderationRates.approvalRate,
        rejectionRate: moderationRates.rejectionRate,
      },
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/analytics", requestId });
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 });
  }
}
