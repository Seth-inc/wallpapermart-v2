import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const results = await db
      .select()
      .from(wallpapers)
      .where(and(eq(wallpapers.slug, slug), eq(wallpapers.status, "approved")))
      .limit(1);

    if (results.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Increment views
    await db.execute(
      sql`UPDATE wallpapers SET views = views + 1 WHERE slug = ${slug}`
    );

    // Get related wallpapers
    const wallpaper = results[0];
    const related = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.category, wallpaper.category!))
      .limit(8);

    return NextResponse.json({
      wallpaper: { ...wallpaper, views: wallpaper.views + 1 },
      related: related.filter((r) => r.id !== wallpaper.id).slice(0, 6),
    });
  } catch (error) {
    console.error("Wallpaper GET error:", error);
    return NextResponse.json({ error: "Failed to fetch wallpaper" }, { status: 500 });
  }
}
