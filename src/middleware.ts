/**
 * Edge middleware.
 *
 * Tags every /api/* request with an `x-request-id` (honoring one supplied by
 * an upstream proxy) and mirrors it onto the response so client-side errors
 * can be correlated with server logs. Extended in Module E with CORS.
 */
import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
