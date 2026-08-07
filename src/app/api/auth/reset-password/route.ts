import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/session";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

const MIN_PASSWORD_LENGTH = 12;

/**
 * POST /api/auth/reset-password
 *
 * Redeem a password-reset token. Validates the token (constant-time, 1h
 * expiry), sets the new password, clears the token, and destroys the session
 * cookie so the user is forced to log in again with the new credential.
 */
async function resetPasswordHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const body = await req.json();
    const token = typeof body?.token === "string" ? body.token : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    if (!token || !newPassword) {
      return NextResponse.json({ error: "Token and new password are required" }, { status: 400 });
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json(
        { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long` },
        { status: 422 },
      );
    }

    const ok = await userService.resetPasswordWithToken(token, newPassword);
    if (!ok) {
      return NextResponse.json({ error: "Reset link is invalid or has expired" }, { status: 400 });
    }

    // Force a fresh login with the new password.
    const clearCookie = await destroySession();
    const response = NextResponse.json({ success: true });
    response.cookies.set(clearCookie.name, clearCookie.value, clearCookie.options);

    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/reset-password", requestId });
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}

export const POST = withRateLimit("reset-password", resetPasswordHandler);
