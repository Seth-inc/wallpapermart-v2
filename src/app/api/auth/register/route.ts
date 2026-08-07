import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/session";
import { notificationService } from "@/lib/services/NotificationService";
import { userService } from "@/lib/services/UserService";
import { emailService } from "@/lib/services/EmailService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

async function registerHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const body = await req.json();
    const { email, username, password, displayName } = body;

    if (!email || !username || !password) {
      return NextResponse.json({ error: "All fields required" }, { status: 400 });
    }

    // Reject weak passwords — minimum 12 characters
    if (password.length < 12) {
      return NextResponse.json(
        { error: "Password must be at least 12 characters long" },
        { status: 422 },
      );
    }

    const existing = await db
      .select()
      .from(users)
      .where(or(eq(users.email, email.toLowerCase().trim()), eq(users.username, username.toLowerCase().trim())))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json({ error: "Email or username already taken" }, { status: 409 });
    }

    const hash = await bcrypt.hash(password, 10);

    const result = await db.insert(users).values({
      email: email.toLowerCase().trim(),
      username: username.toLowerCase().trim(),
      passwordHash: hash,
      displayName: displayName || username,
      isAdmin: false,
    }).returning();

    const user = result[0];

    // Welcome notification — non-blocking if it fails
    notificationService
      .create(user.id, {
        type: "system",
        title: "Welcome to WallpaperMart!",
        message: "Thanks for joining. Start exploring amazing wallpapers.",
        link: "/explore",
      })
      .catch(() => {});

    // Verification email — fire-and-forget like the notification. If it
    // fails (or Resend is unconfigured), the user can resend from settings.
    userService
      .generateVerificationToken(user.id)
      .then((token) => emailService.sendVerificationEmail(user.email, token))
      .catch(() => {});

    // Create signed session
    const sessionCookie = await createSession({
      id: user.id,
      email: user.email,
      username: user.username,
      isAdmin: user.isAdmin,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        isAdmin: user.isAdmin,
        emailVerified: user.emailVerified,
        avatar: user.avatar,
        coverImage: user.coverImage,
        bio: user.bio,
        totalUploads: user.totalUploads,
        totalDownloads: user.totalDownloads,
      },
    });

    response.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.options);

    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/register", requestId });
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}

export const POST = withRateLimit("register", registerHandler);
