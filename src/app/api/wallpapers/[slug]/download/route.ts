import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    await db.execute(
      sql`UPDATE wallpapers SET downloads = downloads + 1 WHERE slug = ${slug}`
    );

    const results = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.slug, slug))
      .limit(1);

    if (results.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ 
      downloadUrl: results[0].imageUrl,
      downloads: results[0].downloads 
    });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
