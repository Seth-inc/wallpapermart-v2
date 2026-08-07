import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createSession } from "@/lib/session";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";
const OAUTH_STATE_COOKIE = "oauth_state";
const OAUTH_VERIFIER_COOKIE = "oauth_code_verifier";

function clearOAuthCookies(response: NextResponse): NextResponse {
  response.cookies.set(OAUTH_STATE_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 0, path: "/" });
  response.cookies.set(OAUTH_VERIFIER_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 0, path: "/" });
  return response;
}

function fail(reqUrl: string, reason: string): NextResponse {
  const response = NextResponse.redirect(new URL("/login?error=google", reqUrl));
  return clearOAuthCookies(response);
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

/**
 * GET /api/auth/google/callback
 *
 * Exchange the authorization code for tokens (with the PKCE verifier),
 * fetch the user's Google profile, upsert the user, and issue a session.
 * Any failure redirects back to /login?error=google.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  const { searchParams } = req.nextUrl;

  // User denied the consent screen, or Google signalled an error.
  if (searchParams.get("error")) {
    return fail(req.url, "google_denied");
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const codeVerifier = req.cookies.get(OAUTH_VERIFIER_COOKIE)?.value;

  if (!code || !state || !cookieState || !codeVerifier) {
    return fail(req.url, "missing_params");
  }
  if (!timingSafeEqualHex(state, cookieState)) {
    return fail(req.url, "state_mismatch");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return fail(req.url, "misconfigured");
  }

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wallpapermart.com";
    const redirectUri = `${siteUrl}/api/auth/google/callback`;

    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      monitoring.reportError(new Error(`Google token exchange failed (${tokenRes.status})`), {
        route: "/api/auth/google/callback",
        requestId,
      });
      return fail(req.url, "token_exchange");
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return fail(req.url, "no_access_token");
    }

    const infoRes = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) {
      return fail(req.url, "userinfo");
    }

    const profile = (await infoRes.json()) as {
      id?: string;
      email?: string;
      verified_email?: boolean;
      name?: string | null;
    };
    if (!profile.id || !profile.email || !profile.verified_email) {
      // Google requires the account to have a verified email before we allow
      // sign-in — an unverified address would let anyone claim it.
      return fail(req.url, "unverified_email");
    }

    const user = await userService.findOrCreateGoogleUser({
      googleId: profile.id,
      email: profile.email,
      name: profile.name,
    });

    const sessionCookie = await createSession({
      id: user.id,
      email: user.email,
      username: user.username,
      isAdmin: user.isAdmin,
    });

    const response = NextResponse.redirect(new URL("/", req.url));
    response.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.options);
    return clearOAuthCookies(response);
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/google/callback", requestId });
    return fail(req.url, "exception");
  }
}
