import { NextRequest, NextResponse } from "next/server";
import { wallpaperService } from "@/lib/services/WallpaperService";
import { monitoring } from "@/lib/monitoring";
import { logAfterRequest } from "@/lib/monitoring/timing";

/**
 * GET /api/wallpapers/[slug]
 *
 * Returns a single approved wallpaper by slug, increments views,
 * and includes related wallpapers from the same category.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  const timing = logAfterRequest({ route: "/api/wallpapers/[slug]", requestId });

  try {
    const { slug } = await params;

    const result = await wallpaperService.getWallpaperBySlug(slug);

    if (!result) {
      timing.success(404);
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    timing.success();
    return NextResponse.json(result);
  } catch (error) {
    timing.failure(500);
    monitoring.reportError(error, { route: "/api/wallpapers/[slug]", requestId });
    return NextResponse.json(
      { error: "Failed to fetch wallpaper" },
      { status: 500 },
    );
  }
}
