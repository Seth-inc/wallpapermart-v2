import { NextRequest, NextResponse } from "next/server";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/users/[username]
 *
 * A user's public profile. Email is never exposed here (only the owner
 * sees it via /api/auth/me). Stats are real: uploads, downloads, and
 * likes received across the user's approved wallpapers.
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

    return NextResponse.json({ user });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/users/[username]", requestId });
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}
