import { db } from "@/db";
import { wallpapers, wallpaperLikes } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export interface ToggleLikeResult {
  liked: boolean;
  likes: number;
}

export interface LikedWallpaper {
  id: number;
  title: string;
  slug: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  originalWidth: number;
  originalHeight: number;
  category: string | null;
  likes: number;
  views: number;
  downloads: number;
  creatorName: string | null;
  isAiGenerated: boolean;
  createdAt: string;
}

/**
 * FavoriteService — manages the like/unlike system.
 *
 * Likes are keyed by `visitorId` which can represent either an
 * authenticated user ("user_{id}") or an anonymous visitor (UUID cookie).
 */
export class FavoriteService {
  /**
   * Toggle a like on a wallpaper for a given visitor.
   *
   * - If the visitor has already liked the wallpaper, the like is removed.
   * - If not, a new like is created.
   * - The wallpaper's `likes` counter is kept in sync.
   *
   * @returns The new liked state and updated like count.
   */
  async toggleLike(
    wallpaperId: number,
    visitorId: string,
  ): Promise<ToggleLikeResult> {
    // Check for existing like
    const [existing] = await db
      .select({ id: wallpaperLikes.id })
      .from(wallpaperLikes)
      .where(
        and(
          eq(wallpaperLikes.wallpaperId, wallpaperId),
          eq(wallpaperLikes.visitorId, visitorId),
        ),
      )
      .limit(1);

    if (existing) {
      // Unlike — remove the row and decrement counter
      await db
        .delete(wallpaperLikes)
        .where(eq(wallpaperLikes.id, existing.id));

      const [updated] = await db
        .update(wallpapers)
        .set({ likes: sql`GREATEST(${wallpapers.likes} - 1, 0)` })
        .where(eq(wallpapers.id, wallpaperId))
        .returning({ likes: wallpapers.likes });

      return { liked: false, likes: updated?.likes ?? 0 };
    } else {
      // Like — insert row and increment counter
      await db.insert(wallpaperLikes).values({
        wallpaperId,
        visitorId,
      });

      const [updated] = await db
        .update(wallpapers)
        .set({ likes: sql`${wallpapers.likes} + 1` })
        .where(eq(wallpapers.id, wallpaperId))
        .returning({ likes: wallpapers.likes });

      return { liked: true, likes: updated?.likes ?? 0 };
    }
  }

  /**
   * Check whether a visitor has liked a specific wallpaper.
   */
  async isLiked(
    wallpaperId: number,
    visitorId: string,
  ): Promise<boolean> {
    const [row] = await db
      .select({ id: wallpaperLikes.id })
      .from(wallpaperLikes)
      .where(
        and(
          eq(wallpaperLikes.wallpaperId, wallpaperId),
          eq(wallpaperLikes.visitorId, visitorId),
        ),
      )
      .limit(1);

    return !!row;
  }

  /**
   * Toggle a like on a wallpaper identified by slug.
   * Resolves the slug to an ID internally, then delegates to toggleLike().
   * Returns null if the wallpaper does not exist.
   */
  async toggleLikeBySlug(
    slug: string,
    visitorId: string,
  ): Promise<ToggleLikeResult | null> {
    const [wallpaper] = await db
      .select({ id: wallpapers.id })
      .from(wallpapers)
      .where(eq(wallpapers.slug, slug))
      .limit(1);

    if (!wallpaper) return null;

    return this.toggleLike(wallpaper.id, visitorId);
  }

  /**
   * Check whether a visitor has liked a wallpaper identified by slug.
   * Returns null if the wallpaper does not exist, false if not liked, true if liked.
   */
  async isLikedBySlug(
    slug: string,
    visitorId: string,
  ): Promise<boolean | null> {
    const [wallpaper] = await db
      .select({ id: wallpapers.id })
      .from(wallpapers)
      .where(eq(wallpapers.slug, slug))
      .limit(1);

    if (!wallpaper) return null;

    return this.isLiked(wallpaper.id, visitorId);
  }

  /**
   * Get all wallpapers liked by a visitor.
   *
   * Only returns approved wallpapers.
   */
  async getLikedWallpapers(
    visitorId: string,
  ): Promise<LikedWallpaper[]> {
    const rows = await db
      .select({
        id: wallpapers.id,
        title: wallpapers.title,
        slug: wallpapers.slug,
        imageUrl: wallpapers.imageUrl,
        thumbnailUrl: wallpapers.thumbnailUrl,
        originalWidth: wallpapers.originalWidth,
        originalHeight: wallpapers.originalHeight,
        category: wallpapers.category,
        likes: wallpapers.likes,
        views: wallpapers.views,
        downloads: wallpapers.downloads,
        creatorName: wallpapers.creatorName,
        isAiGenerated: wallpapers.isAiGenerated,
        createdAt: wallpapers.createdAt,
      })
      .from(wallpaperLikes)
      .innerJoin(wallpapers, eq(wallpaperLikes.wallpaperId, wallpapers.id))
      .where(
        and(
          eq(wallpaperLikes.visitorId, visitorId),
          eq(wallpapers.status, "approved"),
        ),
      )
      .orderBy(sql`${wallpaperLikes.createdAt} desc`);

    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString?.() ?? String(r.createdAt),
    }));
  }
}

/** Singleton export */
export const favoriteService = new FavoriteService();
