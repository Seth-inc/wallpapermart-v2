import { db } from "@/db";
import { wallpapers, moderationLogs } from "@/db/schema";
import { eq, and, sql, desc, inArray, ilike, getTableColumns } from "drizzle-orm";

export interface ModerationFilters {
  page?: number;
  limit?: number;
  search?: string;
  source?: string;
  status?: string;
  creatorId?: number | null;
  dateFrom?: string | null;
  dateTo?: string | null;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * ModerationService — handles admin moderation of wallpapers.
 *
 * Provides search, filtering, bulk actions, and an audit log
 * for all moderation decisions.
 */
export class ModerationService {
  /**
   * Get a paginated, filtered list of wallpapers for moderation.
   * Unlike the public WallpaperService, this can return all statuses
   * and supports admin-specific filters.
   */
  async getQueue(
    filters: ModerationFilters,
  ): Promise<PaginatedResult<typeof wallpapers.$inferSelect>> {
    const { page: rawPage = 1, limit: rawLimit = 20, search, source, status = "pending", creatorId, dateFrom, dateTo } = filters;

    // Clamp pagination: page >= 1, 1 <= limit <= 100.
    const page = Math.max(1, Math.floor(rawPage));
    const limit = Math.min(100, Math.max(1, Math.floor(rawLimit)));

    const offset = (page - 1) * limit;
    const conditions: ReturnType<typeof eq>[] = [];

    // Status filter (can be "all" to skip)
    if (status && status !== "all") {
      conditions.push(eq(wallpapers.status, status as "pending" | "approved" | "rejected" | "archived" | "deleted"));
    }

    // Search by title or creator name
    if (search) {
      const searchPattern = `%${search}%`;
      conditions.push(
        sql`(${wallpapers.title} ILIKE ${searchPattern} OR ${wallpapers.creatorName} ILIKE ${searchPattern})` as unknown as ReturnType<typeof eq>,
      );
    }

    // Source filter (user / ai)
    if (source && source !== "all") {
      conditions.push(eq(wallpapers.source, source as "user" | "ai"));
    }

    // Creator filter
    if (creatorId) {
      conditions.push(eq(wallpapers.creatorId, creatorId));
    }

    // Date range filter
    if (dateFrom) {
      conditions.push(sql`${wallpapers.createdAt} >= ${dateFrom}::timestamp` as unknown as ReturnType<typeof eq>);
    }
    if (dateTo) {
      conditions.push(sql`${wallpapers.createdAt} <= ${dateTo}::timestamp` as unknown as ReturnType<typeof eq>);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    // Single round trip: `count(*) OVER()` carries the total on every row, so
    // the separate COUNT query is unnecessary.
    const items = await db
      .select({ ...getTableColumns(wallpapers), total: sql<number>`count(*) OVER()::int` })
      .from(wallpapers)
      .where(where)
      .orderBy(desc(wallpapers.createdAt))
      .limit(limit)
      .offset(offset);

    const total = items[0]?.total ?? 0;

    return {
      items: items.map(({ total: _total, ...rest }) => rest),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Approve a wallpaper and log the action.
   */
  async approve(wallpaperId: number, adminId: number, note?: string): Promise<void> {
    await db.update(wallpapers)
      .set({ status: "approved", updatedAt: new Date() })
      .where(eq(wallpapers.id, wallpaperId));

    await db.insert(moderationLogs).values({
      wallpaperId,
      adminId,
      action: "approved",
      reason: note ?? null,
    });
  }

  /**
   * Reject a wallpaper with a reason and log the action.
   */
  async reject(wallpaperId: number, adminId: number, reason: string): Promise<void> {
    await db.update(wallpapers)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(eq(wallpapers.id, wallpaperId));

    await db.insert(moderationLogs).values({
      wallpaperId,
      adminId,
      action: "rejected",
      reason,
    });
  }

  /**
   * Delete a wallpaper and log the action.
   */
  async remove(wallpaperId: number, adminId: number, reason?: string): Promise<void> {
    await db.delete(wallpapers).where(eq(wallpapers.id, wallpaperId));

    await db.insert(moderationLogs).values({
      wallpaperId,
      adminId,
      action: "deleted",
      reason: reason ?? null,
    });
  }

  /**
   * Bulk approve wallpapers.
   *
   * @returns Number of wallpapers approved.
   */
  async bulkApprove(wallpaperIds: number[], adminId: number): Promise<number> {
    if (wallpaperIds.length === 0) return 0;

    await db.update(wallpapers)
      .set({ status: "approved", updatedAt: new Date() })
      .where(inArray(wallpapers.id, wallpaperIds));

    // Log each approval
    for (const id of wallpaperIds) {
      await db.insert(moderationLogs).values({
        wallpaperId: id,
        adminId,
        action: "approved",
      });
    }

    return wallpaperIds.length;
  }

  /**
   * Bulk reject wallpapers with a shared reason.
   *
   * @returns Number of wallpapers rejected.
   */
  async bulkReject(wallpaperIds: number[], adminId: number, reason: string): Promise<number> {
    if (wallpaperIds.length === 0) return 0;

    await db.update(wallpapers)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(inArray(wallpapers.id, wallpaperIds));

    for (const id of wallpaperIds) {
      await db.insert(moderationLogs).values({
        wallpaperId: id,
        adminId,
        action: "rejected",
        reason,
      });
    }

    return wallpaperIds.length;
  }

  /**
   * Bulk delete wallpapers.
   *
   * @returns Number of wallpapers deleted.
   */
  async bulkDelete(wallpaperIds: number[], adminId: number, reason?: string): Promise<number> {
    if (wallpaperIds.length === 0) return 0;

    await db.delete(wallpapers).where(inArray(wallpapers.id, wallpaperIds));

    for (const id of wallpaperIds) {
      await db.insert(moderationLogs).values({
        wallpaperId: id,
        adminId,
        action: "deleted",
        reason: reason ?? null,
      });
    }

    return wallpaperIds.length;
  }

  /**
   * Get moderation history for a wallpaper.
   */
  async getHistory(wallpaperId: number): Promise<(typeof moderationLogs.$inferSelect)[]> {
    return db
      .select()
      .from(moderationLogs)
      .where(eq(moderationLogs.wallpaperId, wallpaperId))
      .orderBy(desc(moderationLogs.createdAt));
  }
}

/** Singleton export */
export const moderationService = new ModerationService();
