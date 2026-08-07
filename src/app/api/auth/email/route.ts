import { NextRequest, NextResponse } from "next/server";
import { getSession, createSession } from "@/lib/session";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * POST /api/auth/email
 *
 * Change the current user's email address. Requires the current password.
 * The session is re-issued so the cookie payload (which embeds the email)
 * stays consistent with the new address.
 */
async function changeEmailHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json();
    const { currentPassword, newEmail } = body;

    if (!currentPassword || !newEmail) {
      return NextResponse.json({ error: "Current password and new email are required" }, { status: 400 });
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.id))
      .limit(1);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (!user.passwordHash) {
      return NextResponse.json(
        { error: "This account uses Google sign-in and has no password" },
        { status: 400 },
      );
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 });
    }

    const updated = await userService.updateEmail(session.id, newEmail);
    if (updated === null) {
      return NextResponse.json({ error: "Email is already in use" }, { status: 409 });
    }

    // Re-issue the session with the new email embedded.
    const sessionCookie = await createSession({
      id: user.id,
      email: updated.email,
      username: user.username,
      isAdmin: user.isAdmin,
    });

    const response = NextResponse.json({ success: true, user: updated });
    response.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.options);

    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/email", requestId });
    return NextResponse.json({ error: "Failed to update email" }, { status: 500 });
  }
}

export const POST = withRateLimit("sensitive", changeEmailHandler);
