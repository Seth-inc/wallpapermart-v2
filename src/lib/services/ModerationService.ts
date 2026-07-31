import { db } from "@/db";
import { wallpapers, moderationLogs } from "@/db/schema";
import { eq, and, sql, asc, desc, inArray, ilike, getTableColumns } from "drizzle-orm";

export interface ModerationFilters {
  page?: number;
  limit?: number;
  search?: string;
  source?: string;
  status?: string;
  creatorId?: number | null;
  dateFrom?: string | null;
  dateTo?: string | null;
  /** Sort order: newest | oldest | views | downloads | likes */
  sort?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * Normalize a list of strings (tags/colors): trim, drop empties, dedupe
 * case-insensitively, cap item length and total count.
 */
function cleanList(values: string[], max = 20): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values ?? []) {
    const item = (raw ?? "").trim();
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item.slice(0, 50));
    if (out.length >= max) break;
  }
  return out;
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
    const { page: rawPage = 1, limit: rawLimit = 20, search, source, status = "pending", creatorId, dateFrom, dateTo, sort } = filters;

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

    const orderByCol =
      sort === "oldest" ? asc(wallpapers.createdAt)
        : sort === "views" ? desc(wallpapers.views)
          : sort === "downloads" ? desc(wallpapers.downloads)
            : sort === "likes" ? desc(wallpapers.likes)
              : desc(wallpapers.createdAt);

    // Single round trip: `count(*) OVER()` carries the total on every row, so
    // the separate COUNT query is unnecessary.
    const items = await db
      .select({ ...getTableColumns(wallpapers), total: sql<number>`count(*) OVER()::int` })
      .from(wallpapers)
      .where(where)
      .orderBy(orderByCol)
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

  /**
   * Edit a wallpaper's metadata (title, description, category, tags, colors,
   * AI prompt/model, featured flag). Only provided fields are changed; the
   * slug is intentionally left untouched so existing links keep working.
   *
   * @returns false when the wallpaper does not exist, true otherwise.
   */
  async updateMetadata(
    wallpaperId: number,
    input: MetadataInput,
  ): Promise<boolean> {
    const updates = this._buildMetadataUpdates(input);
    if (Object.keys(updates).length <= 1) return false; // nothing but updatedAt

    const [row] = await db
      .update(wallpapers)
      .set(updates)
      .where(eq(wallpapers.id, wallpaperId))
      .returning({ id: wallpapers.id });

    return row !== undefined;
  }

  /**
   * Validate metadata input and produce the column-update object. Shared by
   * the single-wallpaper and bulk editors so both enforce identical rules.
   * Only provided fields are included; nothing is changed for absent fields.
   *
   * @throws Error with a human-readable message for over-length / invalid input.
   */
  private _buildMetadataUpdates(input: MetadataInput): Partial<Record<string, unknown>> {
    const updates: Partial<Record<string, unknown>> = { updatedAt: new Date() };

    if (input.title !== undefined) {
      const title = input.title.trim();
      if (!title) throw new Error("Title is required");
      if (title.length > 300) throw new Error("Title must be 300 characters or fewer");
      updates.title = title;
    }
    if (input.description !== undefined) {
      const description = input.description?.trim() ?? null;
      if (description && description.length > 1000) throw new Error("Description must be 1000 characters or fewer");
      updates.description = description;
    }
    if (input.category !== undefined) {
      const category = input.category?.trim() ?? null;
      if (category && category.length > 100) throw new Error("Category must be 100 characters or fewer");
      updates.category = category;
    }
    if (input.tags !== undefined) updates.tags = cleanList(input.tags);
    if (input.colors !== undefined) updates.colors = cleanList(input.colors);
    if (input.aiPrompt !== undefined) {
      const aiPrompt = input.aiPrompt?.trim() ?? null;
      if (aiPrompt && aiPrompt.length > 2000) throw new Error("Prompt must be 2000 characters or fewer");
      updates.aiPrompt = aiPrompt;
    }
    if (input.aiModel !== undefined) {
      const aiModel = input.aiModel?.trim() ?? null;
      if (aiModel && aiModel.length > 100) throw new Error("Model must be 100 characters or fewer");
      updates.aiModel = aiModel;
    }
    if (input.isFeatured !== undefined) updates.isFeatured = input.isFeatured;

    return updates;
  }

  /**
   * Bulk-apply the same metadata fields to many wallpapers at once — used for
   * batch tagging / batch categorization during the content pipeline.
   *
   * @returns Number of rows updated.
   */
  async bulkUpdateMetadata(wallpaperIds: number[], input: MetadataInput): Promise<number> {
    if (wallpaperIds.length === 0) return 0;

    const updates = this._buildMetadataUpdates(input);
    if (Object.keys(updates).length <= 1) return 0; // nothing but updatedAt

    const result = await db
      .update(wallpapers)
      .set(updates)
      .where(inArray(wallpapers.id, wallpaperIds));

    return result.rowCount ?? wallpaperIds.length;
  }
}

interface MetadataInput {
  title?: string;
  description?: string | null;
  category?: string | null;
  tags?: string[];
  colors?: string[];
  aiPrompt?: string | null;
  aiModel?: string | null;
  isFeatured?: boolean;
}

/** Singleton export */
export const moderationService = new ModerationService();
