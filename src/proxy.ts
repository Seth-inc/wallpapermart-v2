/**
 * Edge proxy (Next 16 renamed the `middleware` file convention to `proxy`).
 *
 * 1. Tags every /api/* request with an `x-request-id` (honoring one supplied
 *    by an upstream proxy) and mirrors it onto the response so client-side
 *    errors can be correlated with server logs.
 * 2. Emits CORS headers (and answers preflights) only when the request origin
 *    is listed in `CORS_ALLOWED_ORIGINS` — with the env var unset no CORS
 *    headers are produced at all, preserving same-origin behaviour.
 */
import { NextRequest, NextResponse } from "next/server";

const CORS_ALLOWED_ORIGINS = (process.env.CORS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const CORS_ALLOW_METHODS = "GET,POST,PATCH,DELETE,OPTIONS";
const CORS_ALLOW_HEADERS_DEFAULT = "Content-Type,Authorization,x-request-id,x-bootstrap-secret";

/** Returns the origin if it is allow-listed, otherwise null. */
function allowedOrigin(origin: string | null): string | null {
  if (!origin || CORS_ALLOWED_ORIGINS.length === 0) return null;
  return CORS_ALLOWED_ORIGINS.includes(origin) ? origin : null;
}

export function proxy(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const origin = allowedOrigin(request.headers.get("origin"));

  // CORS preflight
  if (request.method === "OPTIONS") {
    if (!origin) {
      return new NextResponse(null, { status: 204 });
    }
    const response = new NextResponse(null, { status: 204 });
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", CORS_ALLOW_METHODS);
    response.headers.set(
      "Access-Control-Allow-Headers",
      request.headers.get("access-control-request-headers") ?? CORS_ALLOW_HEADERS_DEFAULT,
    );
    response.headers.set("Access-Control-Max-Age", "86400");
    response.headers.set("Vary", "Origin");
    return response;
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("x-request-id", requestId);

  if (origin) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Vary", "Origin");
  }

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
