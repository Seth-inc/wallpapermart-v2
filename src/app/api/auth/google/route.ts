import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { monitoring } from "@/lib/monitoring";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const OAUTH_STATE_COOKIE = "oauth_state";
const OAUTH_VERIFIER_COOKIE = "oauth_code_verifier";
const OAUTH_MAX_AGE_SECONDS = 60 * 10; // 10 minutes — the flow must finish quickly

function oauthCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: OAUTH_MAX_AGE_SECONDS,
    path: "/",
  };
}

/**
 * GET /api/auth/google
 *
 * Begin the Google OAuth 2.0 flow (authorization code + PKCE).
 *
 * - When Google credentials are not configured, redirect back to /login with
 *   an error so the button degrades gracefully (matches config warnings).
 * - Otherwise store a short-lived `state` and `code_verifier` in HttpOnly
 *   cookies, then redirect to Google. The callback exchanges the code with
 *   the verifier, so a leaked authorization code is useless without it.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=oauth", req.url));
  }

  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://wallpapermart.com";
    const redirectUri = `${siteUrl}/api/auth/google/callback`;

    const state = randomBytes(32).toString("hex");
    const codeVerifier = randomBytes(32).toString("base64url"); // 43 chars, PKCE-compliant
    const codeChallenge = createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      prompt: "select_account",
      access_type: "online",
    });

    const response = NextResponse.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
    response.cookies.set(OAUTH_STATE_COOKIE, state, oauthCookieOptions());
    response.cookies.set(OAUTH_VERIFIER_COOKIE, codeVerifier, oauthCookieOptions());

    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/auth/google", requestId });
    return NextResponse.redirect(new URL("/login?error=oauth", req.url));
  }
}
