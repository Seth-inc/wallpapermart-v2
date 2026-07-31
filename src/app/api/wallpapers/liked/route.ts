import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/session";
import { getVisitorId, getVisitorCookieConfig } from "@/lib/visitor";
import { favoriteService } from "@/lib/services/FavoriteService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/wallpapers/liked
 *
 * Returns all wallpapers liked by the current visitor.
 * Works for both authenticated users (session) and anonymous visitors (cookie).
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const cookieStore = await cookies();
    const session = await getSession();
    const sessionId = session?.id ?? null;
    const { visitorId, needsCookie, cookieValue } = getVisitorId(
      cookieStore,
      sessionId,
    );

    const wallpapers = await favoriteService.getLikedWallpapers(visitorId);

    const response = NextResponse.json({ wallpapers });

    // Set visitor cookie if this is a new anonymous visitor
    if (needsCookie && cookieValue) {
      const config = getVisitorCookieConfig(cookieValue);
      response.cookies.set(config.name, config.value, config.options);
    }

    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/wallpapers/liked", requestId });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
