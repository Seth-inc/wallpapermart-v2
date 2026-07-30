import { NextRequest, NextResponse } from "next/server";
import { wallpaperService } from "@/lib/services/WallpaperService";

/**
 * GET /api/wallpapers/[slug]
 *
 * Returns a single approved wallpaper by slug, increments views,
 * and includes related wallpapers from the same category.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;

    const result = await wallpaperService.getWallpaperBySlug(slug);

    if (!result) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Wallpaper GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch wallpaper" },
      { status: 500 },
    );
  }
}
