import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db } from "@/db";
import { categories, users } from "@/db/schema";
import { DEFAULT_CATEGORIES } from "@/lib/seed-data";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

async function seedHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    // Require BOOTSTRAP_SECRET header
    const bootstrapSecret = req.headers.get("x-bootstrap-secret");
    const expectedSecret = process.env.BOOTSTRAP_SECRET;

    if (!expectedSecret) {
      return NextResponse.json(
        { error: "BOOTSTRAP_SECRET is not configured on the server" },
        { status: 500 },
      );
    }

    // Constant-time compare — same pattern as the cron secret check in
    // `src/lib/admin.ts` and the token compares in UserService.
    const a = Buffer.from(bootstrapSecret ?? "", "utf8");
    const b = Buffer.from(expectedSecret, "utf8");
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid or missing bootstrap secret" },
        { status: 403 },
      );
    }

    // Check if already bootstrapped — look for any admin user
    const existingAdmins = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(sql`is_admin = true`);

    if (existingAdmins[0] && Number(existingAdmins[0].count) > 0) {
      return NextResponse.json(
        { message: "Already bootstrapped" },
        { status: 409 },
      );
    }

    // Create admin user from environment variables
    const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
    const adminUsername = process.env.BOOTSTRAP_ADMIN_USERNAME;
    const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;

    if (!adminEmail || !adminUsername || !adminPassword) {
      return NextResponse.json(
        { error: "BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_USERNAME, and BOOTSTRAP_ADMIN_PASSWORD must be set" },
        { status: 500 },
      );
    }

    if (adminPassword.length < 12) {
      return NextResponse.json(
        { error: "BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters" },
        { status: 500 },
      );
    }

    const hash = await bcrypt.hash(adminPassword, 10);
    await db.insert(users).values({
      email: adminEmail.toLowerCase().trim(),
      username: adminUsername.toLowerCase().trim(),
      passwordHash: hash,
      displayName: "Admin",
      isAdmin: true,
    });

    // Seed default categories
    for (const cat of DEFAULT_CATEGORIES) {
      await db.insert(categories).values(cat).onConflictDoNothing();
    }

    return NextResponse.json({
      message: "Bootstrap completed successfully",
      adminEmail: adminEmail.toLowerCase().trim(),
      adminUsername: adminUsername.toLowerCase().trim(),
      categories: DEFAULT_CATEGORIES.length,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/seed", requestId });
    return NextResponse.json({ error: "Bootstrap failed" }, { status: 500 });
  }
}

export const POST = withRateLimit("seed", seedHandler);
