import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, username, password, displayName } = body;

    if (!email || !username || !password) {
      return NextResponse.json({ error: "All fields required" }, { status: 400 });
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
    const token = Buffer.from(JSON.stringify({
      id: user.id,
      email: user.email,
      ts: Date.now()
    })).toString("base64");

    const response = NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        isAdmin: user.isAdmin,
        avatar: user.avatar,
        bio: user.bio,
        totalUploads: user.totalUploads,
        totalDownloads: user.totalDownloads,
      },
    });

    response.cookies.set("auth_token", token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
