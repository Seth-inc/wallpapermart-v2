import { NextRequest, NextResponse } from "next/server";
import { wallpaperService } from "@/lib/services/WallpaperService";
import { monitoring } from "@/lib/monitoring";
import { logAfterRequest } from "@/lib/monitoring/timing";

/**
 * GET /api/search?q=...&page=...
 *
 * Search approved wallpapers by title, description, category, and tags.
 * Results are ordered by popularity (downloads descending).
 * Searches are logged for trend analysis.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  const timing = logAfterRequest({ route: "/api/search", requestId });

  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 24;

    if (!q.trim()) {
      return NextResponse.json({ wallpapers: [], total: 0 });
    }

    const result = await wallpaperService.getWallpapers({
      search: q,
      page,
      limit,
      sort: "popular",
    });

    // Log the search query with actual result count
    await wallpaperService.logSearch(q, result.total);

    timing.success();
    return NextResponse.json({
      wallpapers: result.wallpapers,
      total: result.total,
      page,
      query: q,
    });
  } catch (error) {
    timing.failure(500);
    monitoring.reportError(error, { route: "/api/search", requestId });
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
