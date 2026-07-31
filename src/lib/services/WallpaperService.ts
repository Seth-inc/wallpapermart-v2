import { db } from "@/db";
import { wallpapers, searchLogs } from "@/db/schema";
import { desc, eq, ilike, or, sql, asc, and, getTableColumns } from "drizzle-orm";
import { analyticsService } from "@/lib/services/AnalyticsService";

type WallpaperStatus = "pending" | "approved" | "rejected" | "archived" | "deleted";

export interface WallpaperFilters {
  page?: number;
  limit?: number;
  category?: string | null;
  search?: string | null;
  sort?: string;
  featured?: string | null;
  aiOnly?: string | null;
  status?: WallpaperStatus;
  creatorId?: number | null;
}

export interface PaginatedResult<T> {
  wallpapers: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface RelatedResult {
  wallpaper: typeof wallpapers.$inferSelect & { views: number };
  related: (typeof wallpapers.$inferSelect)[];
}

/**
 * WallpaperService — business logic for querying wallpapers.
 *
 * All read operations go through here so API routes stay thin
 * and query logic is reusable.
 */
export class WallpaperService {
  /**
   * Get a paginated, filtered list of wallpapers.
   *
   * By default only returns approved wallpapers.
   */
  async getWallpapers(
    filters: WallpaperFilters,
  ): Promise<PaginatedResult<typeof wallpapers.$inferSelect>> {
    const {
      page: rawPage = 1,
      limit: rawLimit = 20,
      category,
      search,
      sort = "latest",
      featured,
      aiOnly,
      status = "approved",
      creatorId,
    } = filters;

    // Clamp pagination: page >= 1, 1 <= limit <= 100.
    const page = Math.max(1, Math.floor(rawPage));
    const limit = Math.min(100, Math.max(1, Math.floor(rawLimit)));

    const offset = (page - 1) * limit;

    // Build the query dynamically
    const conditions = [eq(wallpapers.status, status)];

    if (category) {
      conditions.push(eq(wallpapers.category, category));
    }

    if (search) {
      const searchCondition = or(
        ilike(wallpapers.title, `%${search}%`),
        ilike(wallpapers.description, `%${search}%`),
        ilike(wallpapers.category, `%${search}%`),
        sql`${wallpapers.tags}::text ILIKE ${"%" + search + "%"}`,
      );
      if (searchCondition) conditions.push(searchCondition);
    }

    if (featured === "true") {
      conditions.push(eq(wallpapers.isFeatured, true));
    }

    if (aiOnly === "true") {
      conditions.push(eq(wallpapers.isAiGenerated, true));
    }

    if (creatorId) {
      conditions.push(eq(wallpapers.creatorId, creatorId));
    }

    const where = and(...conditions) ?? sql`true`;

    // Sort
    let orderBy;
    switch (sort) {
      case "popular":
        orderBy = desc(wallpapers.downloads);
        break;
      case "trending":
        orderBy = desc(wallpapers.views);
        break;
      case "liked":
        orderBy = desc(wallpapers.likes);
        break;
      case "oldest":
        orderBy = asc(wallpapers.createdAt);
        break;
      default:
        orderBy = desc(wallpapers.createdAt);
    }

    // Single round trip: `count(*) OVER()` carries the total on every row, so
    // the separate COUNT query is unnecessary.
    const results = await db
      .select({ ...getTableColumns(wallpapers), total: sql<number>`count(*) OVER()::int` })
      .from(wallpapers)
      .where(where)
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    const total = results[0]?.total ?? 0;

    return {
      wallpapers: results.map(({ total: _total, ...rest }) => rest),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get a single wallpaper by slug, along with related wallpapers.
   * Increments the view count.
   */
  async getWallpaperBySlug(slug: string): Promise<RelatedResult | null> {
    const results = await db
      .select()
      .from(wallpapers)
      .where(and(eq(wallpapers.slug, slug), eq(wallpapers.status, "approved")))
      .limit(1);

    if (results.length === 0) return null;

    const wallpaper = results[0];

    // Increment views
    await db.execute(
      sql`UPDATE wallpapers SET views = views + 1 WHERE slug = ${slug}`,
    );

    // Track analytics event
    analyticsService.recordEvent("view", { wallpaperId: wallpaper.id }).catch(() => {});

    // Get related wallpapers (same category). Guard: Drizzle rejects
    // `eq(col, null)`, so skip the query when the wallpaper has no category.
    const related = wallpaper.category
      ? await db
          .select()
          .from(wallpapers)
          .where(eq(wallpapers.category, wallpaper.category))
          .limit(8)
      : [];

    return {
      wallpaper: { ...wallpaper, views: wallpaper.views + 1 },
      related: related.filter((r) => r.id !== wallpaper.id).slice(0, 6),
    };
  }

  /**
   * Log a search query and its result count for trend analysis.
   */
  async logSearch(query: string, results: number): Promise<void> {
    await db.insert(searchLogs).values({ query, results });

    // Track analytics
    analyticsService.recordEvent("search", {
      metadata: { query, results },
    }).catch(() => {});

    if (results === 0) {
      analyticsService.recordEvent("failed_search", {
        metadata: { query },
      }).catch(() => {});
    }
  }
}

/** Singleton export */
export const wallpaperService = new WallpaperService();
