import { db } from "@/db";
import { wallpapers, searchLogs } from "@/db/schema";
import { desc, eq, ilike, or, sql, asc, and, gte, getTableColumns } from "drizzle-orm";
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
  /** Module F — discovery filters */
  color?: string | null; // hex "#rrggbb" — matches dominant colors
  orientation?: string | null; // portrait | landscape | square
  aspect?: string | null; // 16:9 | 9:16 | 4:3 | 3:4 | square | ultrawide
  minWidth?: number | null; // resolution: originalWidth >= minWidth
  creator?: string | null; // creator name (ILIKE)
}

/** Aspect-ratio buckets as [min, max] width/height ratio ranges. */
const ASPECT_BUCKETS: Record<string, { min: number; max: number }> = {
  "16:9": { min: 1.6, max: 2.0 },
  "9:16": { min: 0.5, max: 0.63 },
  "4:3": { min: 1.3, max: 1.5 },
  "3:4": { min: 0.65, max: 0.8 },
  square: { min: 0.9, max: 1.1 },
  ultrawide: { min: 2.0, max: 100 },
};

/**
 * Expand a hex color into the set of quantized hexes that match it.
 * MetadataService quantizes each channel to the nearest multiple of 32, so
 * this covers the target and its 8 neighboring buckets (±32 per channel),
 * making the match tolerant of near-colors. Returns [] for malformed input.
 */
function colorMatchHexes(hex: string): string[] {
  const match = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!match) return [];
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 0xff;
  const g = (value >> 8) & 0xff;
  const b = value & 0xff;
  const quant = (n: number) => Math.min(255, Math.max(0, Math.round(n / 32) * 32));
  const out = new Set<string>();
  for (const dr of [-32, 0, 32])
    for (const dg of [-32, 0, 32])
      for (const db of [-32, 0, 32]) {
        const qr = quant(r + dr);
        const qg = quant(g + dg);
        const qb = quant(b + db);
        out.add(`#${qr.toString(16).padStart(2, "0")}${qg.toString(16).padStart(2, "0")}${qb.toString(16).padStart(2, "0")}`);
      }
  return [...out];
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
      color,
      orientation,
      aspect,
      minWidth,
      creator,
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

    // Module F — discovery filters.
    if (color) {
      const hexes = colorMatchHexes(color);
      if (hexes.length > 0) {
        const colorMatch = or(
          ...hexes.map((h) => sql`${wallpapers.dominantColors} @> ${JSON.stringify([h])}::jsonb`),
        );
        if (colorMatch) conditions.push(colorMatch);
      }
    }

    if (orientation === "portrait") {
      conditions.push(sql`${wallpapers.originalHeight} > ${wallpapers.originalWidth}`);
    } else if (orientation === "landscape") {
      conditions.push(sql`${wallpapers.originalWidth} > ${wallpapers.originalHeight}`);
    } else if (orientation === "square") {
      conditions.push(sql`${wallpapers.originalWidth} = ${wallpapers.originalHeight}`);
    }

    if (aspect) {
      const bucket = ASPECT_BUCKETS[aspect];
      if (bucket) {
        conditions.push(
          sql`(${wallpapers.originalWidth}::float / NULLIF(${wallpapers.originalHeight}, 0)) BETWEEN ${bucket.min} AND ${bucket.max}`,
        );
      }
    }

    if (minWidth && minWidth > 0) {
      conditions.push(gte(wallpapers.originalWidth, minWidth));
    }

    if (creator) {
      conditions.push(ilike(wallpapers.creatorName, `%${creator}%`));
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
