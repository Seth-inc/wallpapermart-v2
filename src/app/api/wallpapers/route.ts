import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers } from "@/db/schema";
import { desc, eq, ilike, or, sql, asc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort") || "latest";
    const featured = searchParams.get("featured");
    const aiOnly = searchParams.get("ai");
    const offset = (page - 1) * limit;

    let query = db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.status, "approved"))
      .$dynamic();

    if (category) {
      query = query.where(eq(wallpapers.category, category));
    }

    if (search) {
      query = query.where(
        or(
          ilike(wallpapers.title, `%${search}%`),
          ilike(wallpapers.description, `%${search}%`),
          ilike(wallpapers.category, `%${search}%`),
          sql`${wallpapers.tags}::text ILIKE ${"%" + search + "%"}`
        )
      );
    }

    if (featured === "true") {
      query = query.where(eq(wallpapers.isFeatured, true));
    }

    if (aiOnly === "true") {
      query = query.where(eq(wallpapers.isAiGenerated, true));
    }

    switch (sort) {
      case "popular":
        query = query.orderBy(desc(wallpapers.downloads));
        break;
      case "trending":
        query = query.orderBy(desc(wallpapers.views));
        break;
      case "liked":
        query = query.orderBy(desc(wallpapers.likes));
        break;
      case "oldest":
        query = query.orderBy(asc(wallpapers.createdAt));
        break;
      default:
        query = query.orderBy(desc(wallpapers.createdAt));
    }

    const results = await query.limit(limit).offset(offset);

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(wallpapers)
      .where(eq(wallpapers.status, "approved"));

    return NextResponse.json({
      wallpapers: results,
      total: Number(countResult[0]?.count || 0),
      page,
      totalPages: Math.ceil(Number(countResult[0]?.count || 0) / limit),
    });
  } catch (error) {
    console.error("Wallpapers GET error:", error);
    return NextResponse.json({ error: "Failed to fetch wallpapers" }, { status: 500 });
  }
}
