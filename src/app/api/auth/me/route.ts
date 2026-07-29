import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

function extractToken(req: NextRequest): string | null {
  // Try cookie first
  const cookieToken = req.cookies.get("auth_token")?.value;
  if (cookieToken) return cookieToken;

  // Try Authorization header
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return null;
}

export async function GET(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) {
      return NextResponse.json({ user: null });
    }

    let decoded;
    try {
      decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    } catch {
      return NextResponse.json({ user: null });
    }

    const id = decoded?.id;
    if (!id || typeof id !== "number") {
      return NextResponse.json({ user: null });
    }

    const result = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        isAdmin: users.isAdmin,
        avatar: users.avatar,
        bio: users.bio,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return NextResponse.json({ user: result[0] || null });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json({ user: null });
  }
}
