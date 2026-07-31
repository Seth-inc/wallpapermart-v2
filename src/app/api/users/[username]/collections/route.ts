import { NextRequest, NextResponse } from "next/server";
import { userService } from "@/lib/services/UserService";
import { db } from "@/db";
import { collections } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/users/[username]/collections
 *
 * A user's public collections. Private collections are never exposed,
 * even to the owner via this route (the owner sees them on /saved).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { username } = await params;
    const user = await userService.getPublicProfile(username);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const rows = await db
      .select()
      .from(collections)
      .where(and(eq(collections.userId, user.id), eq(collections.isPublic, true)))
      .orderBy(desc(collections.wallpaperCount));

    return NextResponse.json({ collections: rows });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/users/[username]/collections", requestId });
    return NextResponse.json({ error: "Failed to fetch collections" }, { status: 500 });
  }
}
