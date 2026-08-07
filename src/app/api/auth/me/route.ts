import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/auth/me
 *
 * Returns the current authenticated user's profile, or null if not logged in.
 */
export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ user: null });
    }

    const user = await userService.getUserById(session.id);
    if (!user) {
      return NextResponse.json({ user: null });
    }

    // `hasPassword` lets the client distinguish Google-only accounts and hide
    // password-confirmation surfaces that don't apply to them.
    const hasPassword = await userService.hasPassword(session.id);
    return NextResponse.json({ user: { ...user, hasPassword } });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/me" });
    return NextResponse.json({ user: null });
  }
}

/**
 * PATCH /api/auth/me
 *
 * Update the current user's profile (displayName, bio, avatar).
 * Requires authentication.
 */
export async function PATCH(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json();
    const { displayName, bio } = body;

    // Only allow updating certain fields
    const update: { displayName?: string | null; bio?: string | null } = {};

    if (displayName !== undefined) {
      if (typeof displayName !== "string" || displayName.length > 150) {
        return NextResponse.json(
          { error: "Display name must be a string with max 150 characters" },
          { status: 400 },
        );
      }
      update.displayName = displayName.trim() || null;
    }

    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.length > 500) {
        return NextResponse.json(
          { error: "Bio must be a string with max 500 characters" },
          { status: 400 },
        );
      }
      update.bio = bio.trim() || null;
    }

    const updatedUser = await userService.updateProfile(session.id, update);

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/me", requestId });
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
