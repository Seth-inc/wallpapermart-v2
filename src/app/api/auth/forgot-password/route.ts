import { NextRequest, NextResponse } from "next/server";
import { userService } from "@/lib/services/UserService";
import { emailService } from "@/lib/services/EmailService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * POST /api/auth/forgot-password
 *
 * Start the password-reset flow. Generates a one-time token (1h expiry) and
 * emails the user a reset link when the address belongs to an account with a
 * password. The response is identical whether or not the email exists, so an
 * attacker cannot enumerate registered addresses. Google-only accounts (no
 * password) are silently skipped for the same reason.
 *
 * `devMode` is true when no Resend key is configured — the reset link is
 * logged to the server and returned as `devUrl` so the flow can be exercised
 * locally. It is never populated in a configured environment.
 */
async function forgotPasswordHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    }

    // Uniform outcome regardless of whether the account exists (anti-enumeration).
    const token = await userService.generatePasswordResetToken(email);
    if (token) {
      // A failed send surfaces as an error — the user can retry, and the
      // caller still receives a generic response either way.
      await emailService.sendPasswordResetEmail(email, token);
    }

    return NextResponse.json({
      success: true,
      message: "If an account exists for that address, a reset link is on its way.",
      devMode: !emailService.isConfigured(),
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/forgot-password", requestId });
    // Deliberately generic — never reveal whether the email exists.
    return NextResponse.json({ success: true });
  }
}

export const POST = withRateLimit("forgot-password", forgotPasswordHandler);
