import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers, users, searchLogs } from "@/db/schema";
import { eq, sql, desc } from "drizzle-orm";
import { isAdminRequest } from "@/lib/admin";
import { analyticsService } from "@/lib/services/AnalyticsService";
import { monitoring } from "@/lib/monitoring";

export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const totalWallpapers = await db.select({ count: sql<number>`count(*)` }).from(wallpapers);
    const pendingWallpapers = await db.select({ count: sql<number>`count(*)` }).from(wallpapers).where(eq(wallpapers.status, "pending"));
    const approvedWallpapers = await db.select({ count: sql<number>`count(*)` }).from(wallpapers).where(eq(wallpapers.status, "approved"));
    const totalUsers = await db.select({ count: sql<number>`count(*)` }).from(users);
    const totalDownloads = await db.select({ total: sql<number>`COALESCE(sum(downloads), 0)` }).from(wallpapers);
    const totalViews = await db.select({ total: sql<number>`COALESCE(sum(views), 0)` }).from(wallpapers);
    const totalLikes = await db.select({ total: sql<number>`COALESCE(sum(likes), 0)` }).from(wallpapers);
    const aiWallpapers = await db.select({ count: sql<number>`count(*)` }).from(wallpapers).where(eq(wallpapers.isAiGenerated, true));
    const recentSearches = await db.select().from(searchLogs).orderBy(desc(searchLogs.createdAt)).limit(20);

    // Get analytics trends
    const [dailyStats, mostViewed, mostDownloaded, moderationRates] = await Promise.all([
      analyticsService.getAllDailyStats(7),
      analyticsService.getMostViewed(7, 5),
      analyticsService.getMostDownloaded(7, 5),
      analyticsService.getModerationRates(7),
    ]);

    return NextResponse.json({
      totalWallpapers: Number(totalWallpapers[0]?.count || 0),
      pendingWallpapers: Number(pendingWallpapers[0]?.count || 0),
      approvedWallpapers: Number(approvedWallpapers[0]?.count || 0),
      totalUsers: Number(totalUsers[0]?.count || 0),
      totalDownloads: Number(totalDownloads[0]?.total || 0),
      totalViews: Number(totalViews[0]?.total || 0),
      totalLikes: Number(totalLikes[0]?.total || 0),
      aiWallpapers: Number(aiWallpapers[0]?.count || 0),
      recentSearches,
      // Analytics
      dailyStats,
      mostViewed,
      mostDownloaded,
      moderationRates,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/stats", requestId });
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
