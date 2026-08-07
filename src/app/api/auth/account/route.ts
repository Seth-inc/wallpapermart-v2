import { NextRequest, NextResponse } from "next/server";
import { getSession, destroySession } from "@/lib/session";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * DELETE /api/auth/account
 *
 * Permanently delete the current user's account and all associated data
 * (wallpapers, likes, collections, notifications, download history, media).
 * The user must confirm with their password.
 */
async function deleteAccountHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    if (!body.password) {
      return NextResponse.json({ error: "Password is required to delete your account" }, { status: 400 });
    }

    const user = await userService.getUserById(session.id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Google-only accounts have no password to confirm deletion with.
    if (!(await userService.hasPassword(session.id))) {
      return NextResponse.json(
        { error: "This account uses Google sign-in and has no password" },
        { status: 400 },
      );
    }

    // Delegate the password verification + deletion to a shared helper so
    // the bcrypt compare and the destructive transaction stay together.
    const deleted = await userService.verifyAndDeleteAccount(session.id, body.password);

    if (!deleted) {
      return NextResponse.json({ error: "Password is incorrect" }, { status: 401 });
    }

    const clearCookie = await destroySession();
    const response = NextResponse.json({ success: true });
    response.cookies.set(clearCookie.name, clearCookie.value, clearCookie.options);
    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/account", requestId });
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }
}

export const DELETE = withRateLimit("sensitive", deleteAccountHandler);
