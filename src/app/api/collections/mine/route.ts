import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { collectionsService } from "@/lib/services/CollectionsService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/collections/mine
 *
 * The current user's collections. With `?wallpaperId=N`, each collection is
 * annotated with a `contains` flag (for the "save to collection" picker).
 * Requires authentication.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const wallpaperIdParam = searchParams.get("wallpaperId");

    if (wallpaperIdParam) {
      const wallpaperId = parseInt(wallpaperIdParam);
      if (!wallpaperId || wallpaperId < 1) {
        return NextResponse.json({ error: "Invalid wallpaperId" }, { status: 400 });
      }
      const collections = await collectionsService.getUserCollectionsWithWallpaper(
        session.id,
        wallpaperId,
      );
      return NextResponse.json({ collections });
    }

    const collections = await collectionsService.getUserCollections(session.id);
    return NextResponse.json({ collections });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections/mine", requestId });
    return NextResponse.json({ error: "Failed to fetch collections" }, { status: 500 });
  }
}
