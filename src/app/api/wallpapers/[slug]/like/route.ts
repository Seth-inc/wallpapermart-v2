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
      sql`UPDATE wallpapers SET likes = likes + 1 WHERE slug = ${slug}`
    );

    const results = await db
      .select({ likes: wallpapers.likes })
      .from(wallpapers)
      .where(eq(wallpapers.slug, slug))
      .limit(1);

    return NextResponse.json({ likes: results[0]?.likes || 0 });
  } catch (error) {
    console.error("Like error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
