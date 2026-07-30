import { db } from "@/db";
import { wallpapers, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import { storage } from "@/lib/storage";
import { validateImage } from "@/lib/validation";
import { generateUniqueSlug, SLUG_MAX_RETRIES } from "@/lib/slug";

export type UploadSource = "user" | "ai" | "stock";

export interface UploadParams {
  /** Raw file buffer */
  file: Buffer;
  /** Declared MIME type (e.g. "image/jpeg") */
  mimeType: string;
  /** Wallpaper title */
  title: string;
  /** Optional description */
  description?: string | null;
  /** Category slug/name */
  category: string;
  /** Comma-separated or array of tags */
  tags?: string | string[];
  /** Whether this was AI-generated */
  isAiGenerated?: boolean;
  /** Origin source */
  source: UploadSource;
  /** Creator's user ID (required for source = "user") */
  creatorId: number;
  /** Creator's display name to embed in the wallpaper record */
  creatorName: string | null;
  /** AI model name (required if isAiGenerated = true) */
  aiModel?: string | null;
  /** AI prompt used (required if isAiGenerated = true) */
  aiPrompt?: string | null;
}

export interface UploadResult {
  wallpaper: typeof wallpapers.$inferSelect;
}

/**
 * Unified upload pipeline.
 *
 * All wallpaper sources (manual uploads, AI generation, future imports)
 * flow through this single service.
 */
export class UploadService {
  /**
   * Process an incoming wallpaper — validate, persist to storage,
   * and insert into the database.
   */
  async handleUpload(params: UploadParams): Promise<UploadResult> {
    // 1. Server-authoritative validation
    const validation = await validateImage(params.file, params.mimeType);
    if (!validation.valid) {
      throw new UploadError(validation.error ?? "Image validation failed");
    }

    // 2. Generate unique slug (retry on collision)
    let slug = generateUniqueSlug(params.title);
    let lastError: unknown;
    for (let attempt = 0; attempt < SLUG_MAX_RETRIES; attempt++) {
      if (attempt > 0) {
        slug = generateUniqueSlug(params.title); // fresh suffix
      }
      try {
        return await this._doInsert({ ...params, slug, width: validation.width, height: validation.height });
      } catch (err: unknown) {
        lastError = err;
        // Only retry on unique-constraint violations
        if (
          err &&
          typeof err === "object" &&
          "code" in err &&
          (err as { code: string }).code === "23505"
        ) {
          continue; // slug collision — retry
        }
        throw err;
      }
    }
    throw lastError ?? new UploadError("Failed to generate unique slug");
  }

  /**
   * Internal insert — extracted so the slug-retry loop can re-call it.
   */
  private async _doInsert(
    params: UploadParams & { slug: string; width: number; height: number },
  ): Promise<UploadResult> {
    const ext = this._extension(params.mimeType);
    const filename = `${Date.now()}-${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}${ext}`;
    const storagePath = `uploads/original/${filename}`;

    // 3. Save to storage provider
    const imageUrl = await storage.save(params.file, storagePath);

    // 4. Resolve tags to JSON array
    const tagArray: string[] =
      typeof params.tags === "string"
        ? params.tags
            .split(",")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean)
        : Array.isArray(params.tags)
          ? params.tags
          : [];

    // 5. Insert DB record
    const [wallpaper] = await db
      .insert(wallpapers)
      .values({
        title: params.title,
        slug: params.slug,
        description: params.description ?? null,
        imageUrl,
        thumbnailUrl: null, // generated in Phase 2
        originalWidth: params.width,
        originalHeight: params.height,
        status: "pending",
        source: params.source,
        creatorId: params.creatorId,
        creatorName: params.creatorName,
        tags: tagArray,
        category: params.category,
        isAiGenerated: params.isAiGenerated ?? false,
        aiModel: params.aiModel ?? null,
        aiPrompt: params.aiPrompt ?? null,
        nsfwScore: 0,
        qualityScore: 80,
      })
      .returning();

    // 6. Increment upload count on user
    await db
      .update(users)
      .set({ totalUploads: sql`${users.totalUploads} + 1` })
      .where(eq(users.id, params.creatorId));

    return { wallpaper };
  }

  private _extension(mimeType: string): string {
    const map: Record<string, string> = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    };
    return map[mimeType] ?? ".jpg";
  }
}

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadError";
  }
}

/** Singleton export */
export const uploadService = new UploadService();
