import { NextRequest, NextResponse } from "next/server";
import { wallpaperService } from "@/lib/services/WallpaperService";

/**
 * GET /api/search?q=...&page=...
 *
 * Search approved wallpapers by title, description, category, and tags.
 * Results are ordered by popularity (downloads descending).
 * Searches are logged for trend analysis.
 */
export async function GET(req: NextRequest) {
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

    return NextResponse.json({
      wallpapers: result.wallpapers,
      total: result.total,
      page,
      query: q,
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
