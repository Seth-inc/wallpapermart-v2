import { db } from "@/db";
import {
  collections,
  collectionWallpapers,
  wallpapers,
} from "@/db/schema";
import { eq, and, desc, asc, sql, getTableColumns } from "drizzle-orm";

export interface CreateCollectionInput {
  name: string;
  description?: string | null;
  isPublic?: boolean;
}

export interface UpdateCollectionInput {
  name?: string;
  description?: string | null;
  isPublic?: boolean;
}

export interface CollectionDetail {
  collection: typeof collections.$inferSelect | null;
  isOwner: boolean;
}

export interface CollectionWallpapersPage {
  wallpapers: (typeof wallpapers.$inferSelect)[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * CollectionsService — personal collections of wallpapers.
 *
 * Collections belong to a user (creator), can be public or private, and
 * hold an ordered list of approved wallpapers. All mutations verify
 * ownership before touching a row.
 */
export class CollectionsService {
  /** Slugify a collection name into a URL-safe slug. */
  private slugify(name: string): string {
    const base =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 120) || "collection";
    return base;
  }

  /** Reserve a unique slug for a new collection. */
  private async uniqueSlug(name: string): Promise<string> {
    const base = this.slugify(name);
    const existing = await db
      .select({ slug: collections.slug })
      .from(collections)
      .where(sql`${collections.slug} LIKE ${base + "%"}`);

    const taken = new Set(existing.map((r) => r.slug));
    if (!taken.has(base)) return base;
    let i = 2;
    while (taken.has(`${base}-${i}`)) i++;
    return `${base}-${i}`;
  }

  /**
   * Create a collection owned by the given user.
   */
  async create(
    userId: number,
    input: CreateCollectionInput,
  ): Promise<typeof collections.$inferSelect> {
    const name = input.name.trim();
    if (!name) {
      throw new Error("Collection name is required");
    }
    if (name.length > 200) {
      throw new Error("Collection name must be at most 200 characters");
    }

    const slug = await this.uniqueSlug(name);
    const [row] = await db
      .insert(collections)
      .values({
        name,
        slug,
        description: input.description?.trim() || null,
        isPublic: input.isPublic ?? true,
        userId,
      })
      .returning();
    return row;
  }

  /**
   * All collections owned by a user, newest first.
   */
  async getUserCollections(
    userId: number,
  ): Promise<(typeof collections.$inferSelect)[]> {
    return db
      .select()
      .from(collections)
      .where(eq(collections.userId, userId))
      .orderBy(desc(collections.createdAt));
  }

  /**
   * A user's collections, each annotated with whether it already contains
   * a given wallpaper. Used by the "save to collection" picker.
   */
  async getUserCollectionsWithWallpaper(
    userId: number,
    wallpaperId: number,
  ): Promise<
    ((typeof collections.$inferSelect) & { contains: boolean })[]
  > {
    const rows = await db
      .select({
        ...getTableColumns(collections),
        contains: sql<boolean>`EXISTS(
          SELECT 1 FROM ${collectionWallpapers} cw
          WHERE cw.collection_id = ${collections.id}
            AND cw.wallpaper_id = ${wallpaperId}
        )`,
      })
      .from(collections)
      .where(eq(collections.userId, userId))
      .orderBy(desc(collections.createdAt));

    return rows.map(({ contains, ...rest }) => ({
      ...rest,
      contains: Boolean(contains),
    }));
  }

  /**
   * Public collections for the community listings.
   */
  async getPublicCollections(): Promise<(typeof collections.$inferSelect)[]> {
    return db
      .select()
      .from(collections)
      .where(eq(collections.isPublic, true))
      .orderBy(desc(collections.wallpaperCount));
  }

  /**
   * Fetch a single collection by slug. Private collections are only
   * returned to their owner.
   */
  async getCollectionBySlug(
    slug: string,
    viewerId: number | null,
  ): Promise<CollectionDetail> {
    const [collection] = await db
      .select()
      .from(collections)
      .where(eq(collections.slug, slug))
      .limit(1);

    if (!collection) return { collection: null, isOwner: false };
    if (!collection.isPublic && collection.userId !== viewerId) {
      return { collection: null, isOwner: false };
    }
    return { collection, isOwner: collection.userId === viewerId };
  }

  /**
   * Update a collection (rename, description, visibility). Ownership required.
   */
  async update(
    userId: number,
    collectionId: number,
    input: UpdateCollectionInput,
  ): Promise<typeof collections.$inferSelect | null> {
    const owned = await this.ownedCollection(userId, collectionId);
    if (!owned) return null;

    const updates: Record<string, unknown> = {};
    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name) throw new Error("Collection name is required");
      if (name.length > 200) {
        throw new Error("Collection name must be at most 200 characters");
      }
      updates.name = name;
      if (name.toLowerCase() !== owned.name.toLowerCase()) {
        updates.slug = await this.uniqueSlug(name);
      }
    }
    if (input.description !== undefined) {
      updates.description = input.description?.trim() || null;
    }
    if (input.isPublic !== undefined) {
      updates.isPublic = Boolean(input.isPublic);
    }

    const [updated] = await db
      .update(collections)
      .set(updates)
      .where(eq(collections.id, collectionId))
      .returning();
    return updated ?? null;
  }

  /**
   * Delete a collection and its wallpaper links. Ownership required.
   */
  async remove(userId: number, collectionId: number): Promise<boolean> {
    const owned = await this.ownedCollection(userId, collectionId);
    if (!owned) return false;

    await db.transaction(async (tx) => {
      await tx
        .delete(collectionWallpapers)
        .where(eq(collectionWallpapers.collectionId, collectionId));
      await tx
        .delete(collections)
        .where(eq(collections.id, collectionId));
    });
    return true;
  }

  /**
   * Add a wallpaper to a collection (idempotent). Ownership required.
   */
  async addWallpaper(
    userId: number,
    collectionId: number,
    wallpaperId: number,
  ): Promise<boolean> {
    const owned = await this.ownedCollection(userId, collectionId);
    if (!owned) return false;

    const [wallpaper] = await db
      .select({ id: wallpapers.id })
      .from(wallpapers)
      .where(and(eq(wallpapers.id, wallpaperId), eq(wallpapers.status, "approved")))
      .limit(1);
    if (!wallpaper) return false;

    const [existing] = await db
      .select({ id: collectionWallpapers.id })
      .from(collectionWallpapers)
      .where(
        and(
          eq(collectionWallpapers.collectionId, collectionId),
          eq(collectionWallpapers.wallpaperId, wallpaperId),
        ),
      )
      .limit(1);
    if (existing) return true; // already present

    const [maxPos] = await db
      .select({ max: sql<number>`COALESCE(MAX(${collectionWallpapers.position}), -1)` })
      .from(collectionWallpapers)
      .where(eq(collectionWallpapers.collectionId, collectionId));

    await db.transaction(async (tx) => {
      await tx.insert(collectionWallpapers).values({
        collectionId,
        wallpaperId,
        position: (maxPos?.max ?? -1) + 1,
      });
      await tx
        .update(collections)
        .set({ wallpaperCount: sql`${collections.wallpaperCount} + 1` })
        .where(eq(collections.id, collectionId));
    });
    return true;
  }

  /**
   * Remove a wallpaper from a collection. Ownership required.
   */
  async removeWallpaper(
    userId: number,
    collectionId: number,
    wallpaperId: number,
  ): Promise<boolean> {
    const owned = await this.ownedCollection(userId, collectionId);
    if (!owned) return false;

    const deleted = await db.transaction(async (tx) => {
      const result = await tx
        .delete(collectionWallpapers)
        .where(
          and(
            eq(collectionWallpapers.collectionId, collectionId),
            eq(collectionWallpapers.wallpaperId, wallpaperId),
          ),
        )
        .returning({ id: collectionWallpapers.id });

      if (result.length > 0) {
        await tx
          .update(collections)
          .set({ wallpaperCount: sql`GREATEST(${collections.wallpaperCount} - 1, 0)` })
          .where(eq(collections.id, collectionId));
      }
      return result.length > 0;
    });
    return deleted;
  }

  /**
   * Reorder wallpapers within a collection. The provided ids must be a
   * permutation of the collection's current members. Ownership required.
   */
  async reorder(
    userId: number,
    collectionId: number,
    orderedWallpaperIds: number[],
  ): Promise<boolean> {
    const owned = await this.ownedCollection(userId, collectionId);
    if (!owned) return false;

    if (orderedWallpaperIds.length === 0) return false;
    const seen = new Set<number>();
    for (const id of orderedWallpaperIds) {
      if (seen.has(id)) return false; // duplicate
      seen.add(id);
    }

    const members = await db
      .select({ wallpaperId: collectionWallpapers.wallpaperId })
      .from(collectionWallpapers)
      .where(eq(collectionWallpapers.collectionId, collectionId));

    const memberIds = members.map((m) => m.wallpaperId);
    if (memberIds.length !== orderedWallpaperIds.length) return false;
    const memberSet = new Set(memberIds);
    if (memberIds.some((id) => !seen.has(id)) || orderedWallpaperIds.some((id) => !memberSet.has(id))) {
      return false; // not a permutation
    }

    await db.transaction(async (tx) => {
      for (let i = 0; i < orderedWallpaperIds.length; i++) {
        await tx
          .update(collectionWallpapers)
          .set({ position: i })
          .where(
            and(
              eq(collectionWallpapers.collectionId, collectionId),
              eq(collectionWallpapers.wallpaperId, orderedWallpaperIds[i]),
            ),
          );
      }
    });
    return true;
  }

  /**
   * Paginated approved wallpapers in a collection, ordered by position.
   */
  async getWallpapers(
    collectionId: number,
    options: { page?: number; limit?: number } = {},
  ): Promise<CollectionWallpapersPage> {
    const page = Math.max(1, Math.floor(options.page ?? 1));
    const limit = Math.min(100, Math.max(1, Math.floor(options.limit ?? 24)));
    const offset = (page - 1) * limit;

    const rows = await db
      .select({
        ...getTableColumns(wallpapers),
        total: sql<number>`count(*) OVER()::int`,
      })
      .from(collectionWallpapers)
      .innerJoin(wallpapers, eq(collectionWallpapers.wallpaperId, wallpapers.id))
      .where(
        and(
          eq(collectionWallpapers.collectionId, collectionId),
          eq(wallpapers.status, "approved"),
        ),
      )
      .orderBy(asc(collectionWallpapers.position), desc(collectionWallpapers.addedAt))
      .limit(limit)
      .offset(offset);

    const total = rows[0]?.total ?? 0;
    return {
      wallpapers: rows.map(({ total: _t, ...rest }) => rest),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /** Fetch a collection only if it belongs to the given user. */
  private async ownedCollection(
    userId: number,
    collectionId: number,
  ): Promise<typeof collections.$inferSelect | null> {
    const [collection] = await db
      .select()
      .from(collections)
      .where(and(eq(collections.id, collectionId), eq(collections.userId, userId)))
      .limit(1);
    return collection ?? null;
  }
}

/** Singleton export */
export const collectionsService = new CollectionsService();
