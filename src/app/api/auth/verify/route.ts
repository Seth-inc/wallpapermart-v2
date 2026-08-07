import { NextRequest, NextResponse } from "next/server";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/auth/verify?token=...
 *
 * Public token redemption endpoint. Validates the token (constant-time,
 * 24h expiry), marks the user's email verified, and clears the token.
 * A consumed, invalid, or expired token returns 400.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const token = req.nextUrl.searchParams.get("token") ?? "";

    const ok = await userService.verifyEmailToken(token);
    if (!ok) {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/verify", requestId });
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
