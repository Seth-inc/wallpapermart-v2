import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { monitoring } from "@/lib/monitoring";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { username } = await params;
    
    const result = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        bio: users.bio,
        avatar: users.avatar,
        isAdmin: users.isAdmin,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: result[0] });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/users/[username]", requestId });
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}
