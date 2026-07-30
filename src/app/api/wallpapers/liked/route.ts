import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/session";
import { getVisitorId, getVisitorCookieConfig } from "@/lib/visitor";
import { favoriteService } from "@/lib/services/FavoriteService";

/**
 * GET /api/wallpapers/liked
 *
 * Returns all wallpapers liked by the current visitor.
 * Works for both authenticated users (session) and anonymous visitors (cookie).
 */
export async function GET(_req: NextRequest) {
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
    console.error("Liked wallpapers error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
