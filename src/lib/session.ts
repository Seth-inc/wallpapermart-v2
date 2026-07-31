import { cookies } from "next/headers";
import crypto from "node:crypto";

export interface SessionPayload {
  id: number;
  email: string;
  username: string;
  isAdmin: boolean;
}

/**
 * Session cookie name. In production the `__Host-` prefix is used — it
 * requires Secure + Path=/ + no Domain, all of which the cookie options
 * below already satisfy, and protects against cookie-tossing by a sibling
 * subdomain. Dev stays on the bare name because `__Host-` requires HTTPS.
 */
export function getSessionCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-session" : "session";
}

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is not set");
  }
  return secret;
}

/**
 * Sign a payload with HMAC SHA256.
 * Returns "base64(payload).base64(signature)".
 */
function sign(payload: SessionPayload): string {
  const secret = getSecret();
  const payloadJson = JSON.stringify(payload);
  const payloadBase64 = Buffer.from(payloadJson, "utf-8").toString("base64url");

  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payloadBase64);
  const signature = hmac.digest("base64url");

  return `${payloadBase64}.${signature}`;
}

/**
 * Verify and decode a signed token.
 * Uses timing-safe comparison to prevent side-channel attacks.
 * Returns null if the token is invalid or expired.
 */
function verify(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadBase64, signature] = parts;

  try {
    const secret = getSecret();
    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(payloadBase64);
    const expectedSignature = hmac.digest("base64url");

    // Timing-safe comparison
    const actualSigBuffer = Buffer.from(signature, "base64url");
    const expectedSigBuffer = Buffer.from(expectedSignature, "base64url");
    if (
      actualSigBuffer.length !== expectedSigBuffer.length ||
      !crypto.timingSafeEqual(actualSigBuffer, expectedSigBuffer)
    ) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payloadBase64, "base64url").toString("utf-8"),
    ) as SessionPayload;

    // Verify required fields
    if (typeof decoded.id !== "number" || !decoded.email || !decoded.username) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

/**
 * Create a session cookie and return the cookie header value string.
 */
export async function createSession(payload: SessionPayload): Promise<{
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
  };
}> {
  const token = sign(payload);

  return {
    name: getSessionCookieName(),
    value: token,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: "/",
    },
  };
}

/**
 * Get the current user session from the request cookies.
 * Returns null if no valid session exists.
 */
export async function getSession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(getSessionCookieName())?.value;
    if (!token) return null;
    return verify(token);
  } catch {
    return null;
  }
}

/**
 * Get session from a raw cookie string value (for server-side requests
 * where cookies() isn't available).
 */
export function getSessionFromToken(token: string | null): SessionPayload | null {
  if (!token) return null;
  return verify(token);
}

/**
 * Destroy the session by clearing the cookie.
 */
export async function destroySession(): Promise<{
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
    path: string;
  };
}> {
  return {
    name: getSessionCookieName(),
    value: "",
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    },
  };
}
