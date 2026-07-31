import { db } from "@/db";
import { analyticsEvents, wallpapers } from "@/db/schema";
import { eq, and, sql, gte, desc, lte } from "drizzle-orm";
import { monitoring } from "@/lib/monitoring";

export interface DailyStat {
  date: string;
  metric: string;
  value: number;
}

export interface TrendItem {
  id: number;
  title: string;
  slug: string;
  value: number;
}

/**
 * AnalyticsService — records events and provides aggregation queries
 * for the admin dashboard.
 *
 * Events are recorded inline by existing services (view, download, like,
 * upload, search, approve, reject).  Aggregation queries are used by
 * the admin dashboard.
 */
export class AnalyticsService {
  /**
   * Record an analytics event.
   */
  async recordEvent(
    eventType: string,
    data?: {
      wallpaperId?: number;
      userId?: number;
      metadata?: Record<string, unknown>;
    },
  ): Promise<void> {
    // Fire-and-forget — don't block the caller
    db.insert(analyticsEvents)
      .values({
        eventType,
        wallpaperId: data?.wallpaperId ?? null,
        userId: data?.userId ?? null,
        metadata: data?.metadata ?? {},
      })
      .catch((err) =>
        monitoring.reportError(err, { route: "AnalyticsService.recordEvent", eventType }),
      );
  }

  /**
   * Get event counts grouped by date for a specific event type.
   *
   * @param eventType  Type of event (view, download, etc.)
   * @param days  Number of days to look back
   */
  async getDailyEvents(eventType: string, days = 7): Promise<DailyStat[]> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        date: sql<string>`${analyticsEvents.createdAt}::date::text`,
        count: sql<number>`count(*)::int`,
      })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventType, eventType),
          gte(analyticsEvents.createdAt, since),
        ),
      )
      .groupBy(sql`${analyticsEvents.createdAt}::date`)
      .orderBy(sql`${analyticsEvents.createdAt}::date`);

    return rows.map((r) => ({
      date: r.date,
      metric: eventType,
      value: r.count,
    }));
  }

  /**
   * Get daily counts for all event types over the last N days.
   * Returns a flat array suitable for charting.
   */
  async getAllDailyStats(days = 7): Promise<DailyStat[]> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        date: sql<string>`${analyticsEvents.createdAt}::date::text`,
        metric: analyticsEvents.eventType,
        count: sql<number>`count(*)::int`,
      })
      .from(analyticsEvents)
      .where(gte(analyticsEvents.createdAt, since))
      .groupBy(
        sql`${analyticsEvents.createdAt}::date`,
        analyticsEvents.eventType,
      )
      .orderBy(sql`${analyticsEvents.createdAt}::date`);

    return rows.map((r) => ({
      date: r.date,
      metric: r.metric,
      value: r.count,
    }));
  }

  /**
   * Get most viewed wallpapers in the last N days.
   */
  async getMostViewed(days = 7, limit = 10): Promise<TrendItem[]> {
    return this.getTrending("view", days, limit);
  }

  /**
   * Get most downloaded wallpapers in the last N days.
   */
  async getMostDownloaded(days = 7, limit = 10): Promise<TrendItem[]> {
    return this.getTrending("download", days, limit);
  }

  /**
   * Get trending wallpapers by event type.
   */
  async getTrending(eventType: string, days = 7, limit = 10): Promise<TrendItem[]> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        wallpaperId: analyticsEvents.wallpaperId,
        count: sql<number>`count(*)::int`,
      })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventType, eventType),
          gte(analyticsEvents.createdAt, since),
          sql`${analyticsEvents.wallpaperId} IS NOT NULL`,
        ),
      )
      .groupBy(analyticsEvents.wallpaperId)
      .orderBy(sql`count(*) DESC`)
      .limit(limit);

    if (rows.length === 0) return [];

    // Resolve wallpaper titles
    const ids = rows.map((r) => r.wallpaperId).filter(Boolean) as number[];
    const wps = await db
      .select({ id: wallpapers.id, title: wallpapers.title, slug: wallpapers.slug })
      .from(wallpapers)
      .where(sql`${wallpapers.id} IN (${ids.join(",")})`);

    const wpMap = new Map(wps.map((w) => [w.id, w]));

    return rows
      .map((r) => {
        const wp = wpMap.get(r.wallpaperId as number);
        return wp
          ? { id: wp.id, title: wp.title, slug: wp.slug, value: r.count }
          : null;
      })
      .filter((item): item is TrendItem => item !== null);
  }

  /**
   * Get approval and rejection rates for the last N days.
   */
  async getModerationRates(days = 7): Promise<{
    approved: number;
    rejected: number;
    approvalRate: number;
    rejectionRate: number;
  }> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [approvedResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventType, "approve"),
          gte(analyticsEvents.createdAt, since),
        ),
      );

    const [rejectedResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(analyticsEvents)
      .where(
        and(
          eq(analyticsEvents.eventType, "reject"),
          gte(analyticsEvents.createdAt, since),
        ),
      );

    const approved = approvedResult?.count ?? 0;
    const rejected = rejectedResult?.count ?? 0;
    const total = approved + rejected;

    return {
      approved,
      rejected,
      approvalRate: total > 0 ? Math.round((approved / total) * 100) : 0,
      rejectionRate: total > 0 ? Math.round((rejected / total) * 100) : 0,
    };
  }
}

/** Singleton export */
export const analyticsService = new AnalyticsService();
