import crypto from "node:crypto";
import type { RequestCookie } from "next/dist/compiled/@edge-runtime/cookies";

/**
 * Visitor cookie name — `__Host-` prefixed in production for the same reason
 * as the session cookie (see session.ts). Dev keeps the bare name since
 * `__Host-` requires HTTPS.
 */
export function getVisitorCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-visitor_id" : "visitor_id";
}

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

/**
 * Resolve a stable visitor identifier for the current request.
 *
 * - For authenticated users the visitorId is `"user_{session.id}"`.
 * - For anonymous visitors a persistent UUID is stored in a cookie.
 *
 * @param cookieStore  The request cookie store (pass `await cookies()`).
 * @param sessionId    The logged-in user's DB id, or `null` for anonymous.
 * @returns            The visitor identifier and (if created) a cookie to set.
 */
export function getVisitorId(
  cookieStore: { get: (name: string) => RequestCookie | undefined; set: (name: string, value: string, options?: Record<string, unknown>) => unknown },
  sessionId: number | null,
): { visitorId: string; needsCookie: boolean; cookieValue?: string } {
  // Authenticated user — use a stable prefixed id
  if (sessionId !== null) {
    return { visitorId: `user_${sessionId}`, needsCookie: false };
  }

  // Anonymous — check for existing cookie
  const existing = cookieStore.get(getVisitorCookieName())?.value;
  if (existing) {
    return { visitorId: existing, needsCookie: false };
  }

  // Create a new visitor UUID
  const newId = crypto.randomUUID();
  return {
    visitorId: newId,
    needsCookie: true,
    cookieValue: newId,
  };
}

/**
 * Cookie configuration for setting the visitor_id cookie in a response.
 */
export function getVisitorCookieConfig(value: string): {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
  };
} {
  return {
    name: getVisitorCookieName(),
    value,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE_SECONDS,
      path: "/",
    },
  };
}
