import type { NextRequest } from "next/server";
import crypto from "node:crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionCookieName, getSessionFromToken } from "./session";

/**
 * Verify that the current request is from an authenticated admin user.
 * Reads the session cookie and checks the database for admin status.
 * Returns the user ID if admin, or null if not authenticated / not admin.
 */
export async function isAdminRequest(req: NextRequest): Promise<number | null> {
  const token = req.cookies.get(getSessionCookieName())?.value;
  if (!token) return null;

  const payload = getSessionFromToken(token);
  if (!payload) return null;

  try {
    const result = await db
      .select({ id: users.id, isAdmin: users.isAdmin })
      .from(users)
      .where(eq(users.id, payload.id))
      .limit(1);

    if (result.length === 0 || !result[0].isAdmin) {
      return null;
    }

    return result[0].id;
  } catch {
    return null;
  }
}

/**
 * Verify a scheduled (cron) request via the `Authorization: Bearer <CRON_SECRET>`
 * header that Vercel attaches to cron invocations. Falls back to the admin
 * session cookie so the scheduler keeps working from the admin dashboard.
 *
 * Returns true when the request is either a valid cron invocation or an
 * authenticated admin. Used instead of `isAdminRequest` alone because cron
 * requests carry no session cookie.
 */
export async function isCronOrAdminRequest(req: NextRequest): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (cronSecret && authHeader) {
    const expected = `Bearer ${cronSecret}`;
    const a = Buffer.from(authHeader, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }

  const adminId = await isAdminRequest(req);
  return adminId !== null;
}
