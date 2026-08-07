import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { userService } from "@/lib/services/UserService";
import { emailService } from "@/lib/services/EmailService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * POST /api/auth/verify/request
 *
 * Generate a fresh verification token (24h expiry) and email the current
 * user a link to redeem it. Returns 400 when the email is already verified.
 *
 * `devMode` is true when no Resend key is configured — in that case the link
 * is logged to the server and returned as `devUrl` so the flow can be
 * exercised locally. It is never populated in a configured environment.
 */
async function requestVerificationHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const user = await userService.getUserById(session.id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (user.emailVerified) {
      return NextResponse.json({ error: "Email is already verified" }, { status: 400 });
    }

    const token = await userService.generateVerificationToken(user.id);
    const result = await emailService.sendVerificationEmail(user.email, token);

    return NextResponse.json({
      success: true,
      devMode: !result.sent,
      ...(result.devUrl ? { devUrl: result.devUrl } : {}),
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/verify/request", requestId });
    return NextResponse.json({ error: "Failed to send verification email" }, { status: 500 });
  }
}

export const POST = withRateLimit("verify-request", requestVerificationHandler);
