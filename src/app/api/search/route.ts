import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers, searchLogs } from "@/db/schema";
import { desc, eq, ilike, or, sql } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 24;
    const offset = (page - 1) * limit;

    if (!q.trim()) {
      return NextResponse.json({ wallpapers: [], total: 0 });
    }

    // Log search
    await db.insert(searchLogs).values({ query: q, results: 0 });

    const results = await db
      .select()
      .from(wallpapers)
      .where(
        or(
          ilike(wallpapers.title, `%${q}%`),
          ilike(wallpapers.description, `%${q}%`),
          ilike(wallpapers.category, `%${q}%`),
          sql`${wallpapers.tags}::text ILIKE ${"%" + q + "%"}`
        )
      )
      .orderBy(desc(wallpapers.downloads))
      .limit(limit)
      .offset(offset);

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(wallpapers)
      .where(
        or(
          ilike(wallpapers.title, `%${q}%`),
          ilike(wallpapers.description, `%${q}%`),
          ilike(wallpapers.category, `%${q}%`),
          sql`${wallpapers.tags}::text ILIKE ${"%" + q + "%"}`
        )
      );

    // Update search log with results count
    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      wallpapers: results.filter(w => w.status === "approved"),
      total,
      page,
      query: q,
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
