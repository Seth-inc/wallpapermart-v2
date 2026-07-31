import { NextRequest, NextResponse } from "next/server";
import { wallpaperService } from "@/lib/services/WallpaperService";
import { monitoring } from "@/lib/monitoring";
import { logAfterRequest } from "@/lib/monitoring/timing";
import { sanitizeSearchInput, parsePositiveInt } from "@/lib/validation";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * GET /api/search?q=...&page=...
 *
 * Search approved wallpapers by title, description, category, and tags.
 * Results are ordered by popularity (downloads descending).
 * Searches are logged for trend analysis.
 */
async function searchHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  const timing = logAfterRequest({ route: "/api/search", requestId });

  try {
    const { searchParams } = new URL(req.url);
    const q = sanitizeSearchInput(searchParams.get("q") || "");
    const page = parsePositiveInt(searchParams.get("page"), 1, 1000);
    const limit = 24;

    // Discovery filters (Module F) — supplement the query.
    const color = searchParams.get("color");
    const orientation = searchParams.get("orientation");
    const aspect = searchParams.get("aspect");
    const minWidthParam = searchParams.get("minWidth");
    const creator = searchParams.get("creator");
    const aiOnly = searchParams.get("ai");

    if (!q) {
      return NextResponse.json({ wallpapers: [], total: 0 });
    }

    const result = await wallpaperService.getWallpapers({
      search: q,
      page,
      limit,
      sort: "popular",
      color,
      orientation,
      aspect,
      minWidth: minWidthParam ? parseInt(minWidthParam) : null,
      creator,
      aiOnly,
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

export const GET = withRateLimit("search", searchHandler);
