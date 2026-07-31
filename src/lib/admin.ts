import type { NextRequest } from "next/server";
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
