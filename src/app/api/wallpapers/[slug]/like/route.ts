import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/session";
import { getVisitorId, getVisitorCookieConfig } from "@/lib/visitor";
import { favoriteService } from "@/lib/services/FavoriteService";
import { notificationService } from "@/lib/services/NotificationService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * POST /api/wallpapers/[slug]/like
 *
 * Toggle like on a wallpaper. Uses visitor ID (authenticated or cookie-based)
 * to track who liked what.
 */
async function likeHandler(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { slug } = await params;

    // Resolve visitor ID
    const cookieStore = await cookies();
    const session = await getSession();
    const sessionId = session?.id ?? null;
    const { visitorId, needsCookie, cookieValue } = getVisitorId(
      cookieStore,
      sessionId,
    );

    // Toggle the like (slug lookup happens inside FavoriteService)
    const result = await favoriteService.toggleLikeBySlug(slug, visitorId);
    if (!result) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Notify the creator on a new like (not on unlike) — non-blocking
    if (result.liked) {
      notificationService
        .notifyWallpaperLiked(slug, sessionId)
        .catch(() => {});
    }

    const response = NextResponse.json(result);

    // Set visitor cookie if this is a new anonymous visitor
    if (needsCookie && cookieValue) {
      const config = getVisitorCookieConfig(cookieValue);
      response.cookies.set(config.name, config.value, config.options);
    }

    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/wallpapers/[slug]/like", requestId });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export const POST = withRateLimit("like", likeHandler);

/**
 * GET /api/wallpapers/[slug]/like
 *
 * Check whether the current visitor has liked this wallpaper.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { slug } = await params;

    const cookieStore = await cookies();
    const session = await getSession();
    const sessionId = session?.id ?? null;
    const { visitorId, needsCookie, cookieValue } = getVisitorId(
      cookieStore,
      sessionId,
    );

    const liked = await favoriteService.isLikedBySlug(slug, visitorId);
    if (liked === null) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const response = NextResponse.json({ liked });

    // Set visitor cookie if this is a new anonymous visitor
    if (needsCookie && cookieValue) {
      const config = getVisitorCookieConfig(cookieValue);
      response.cookies.set(config.name, config.value, config.options);
    }

    return response;
  } catch (error) {
    monitoring.reportError(error, { route: "/api/wallpapers/[slug]/like", requestId });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
