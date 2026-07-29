import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers, users, searchLogs } from "@/db/schema";
import { eq, sql, desc } from "drizzle-orm";

async function verifyAdmin(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get("auth_token")?.value;
  if (!token) return false;
  
  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    const id = decoded?.id;
    if (!id || typeof id !== "number") return false;
    
    const result = await db
      .select({ isAdmin: users.isAdmin })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    
    return result[0]?.isAdmin === true;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const isAdmin = await verifyAdmin(req);
  if (!isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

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
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
