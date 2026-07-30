import sharp from "sharp";
import { db } from "@/db";
import { wallpapers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { storage } from "@/lib/storage";

export interface VariantSpec {
  /** Variant name — used as the subdirectory under uploads/ */
  name: string;
  /** Max width in pixels */
  width: number;
  /** Max height (maintains aspect ratio) */
  height: number;
  /** Quality 1–100 (JPEG/WebP) */
  quality: number;
}

/**
 * Standard image variants.
 *
 * Adjust dimensions as needed — the pipeline preserves aspect ratio
 * so actual output may differ (no cropping, only "fit inside").
 */
export const IMAGE_VARIANTS: VariantSpec[] = [
  { name: "thumbnail", width: 400, height: 400, quality: 75 },
  { name: "mobile", width: 1080, height: 1920, quality: 80 },
  { name: "preview", width: 1920, height: 1080, quality: 85 },
  { name: "desktop", width: 2560, height: 1440, quality: 90 },
];

export interface ThumbnailResult {
  thumbnailUrl: string | null;
  previewUrl: string | null;
  mobileUrl: string | null;
  desktopUrl: string | null;
}

/**
 * ThumbnailService — generates multiple image variants for a wallpaper.
 *
 * Uses Sharp to resize the original image into standard sizes.
 * All variants are saved through the StorageProvider so the system
 * remains backend-agnostic (local / R2 / S3).
 */
export class ThumbnailService {
  /**
   * Generate all image variants from the original image buffer.
   *
   * @param imageBuffer  Original full-resolution image bytes
   * @param originalPath The storage-path of the original (used to derive filenames)
   * @returns            URLs for each generated variant
   */
  async generateVariants(
    imageBuffer: Buffer,
    originalPath: string,
  ): Promise<ThumbnailResult> {
    const baseName = originalPath.replace("uploads/original/", "").replace(/\.\w+$/, "");
    const metadata = await sharp(imageBuffer).metadata();
    const result: ThumbnailResult = {
      thumbnailUrl: null,
      previewUrl: null,
      mobileUrl: null,
      desktopUrl: null,
    };

    // Generate JPEG variants in parallel
    const tasks = IMAGE_VARIANTS.map(async (variant) => {
      const ext = ".webp"; // modern format, good compression
      const variantPath = `uploads/${variant.name}/${baseName}${ext}`;

      const buffer = await sharp(imageBuffer)
        .resize(variant.width, variant.height, {
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: variant.quality })
        .toBuffer();

      const url = await storage.save(buffer, variantPath);

      // Map variant name to result field
      switch (variant.name) {
        case "thumbnail":
          result.thumbnailUrl = url;
          break;
        case "preview":
          result.previewUrl = url;
          break;
        case "mobile":
          result.mobileUrl = url;
          break;
        case "desktop":
          result.desktopUrl = url;
          break;
      }
    });

    await Promise.all(tasks);
    return result;
  }

  /**
   * Update a wallpaper record with generated variant URLs.
   */
  async updateWallpaperVariants(
    wallpaperId: number,
    variants: ThumbnailResult,
  ): Promise<void> {
    const updates: Record<string, string | null> = {};
    if (variants.thumbnailUrl !== null) updates.thumbnailUrl = variants.thumbnailUrl;
    if (variants.previewUrl !== null) updates.previewUrl = variants.previewUrl;
    if (variants.mobileUrl !== null) updates.mobileUrl = variants.mobileUrl;
    if (variants.desktopUrl !== null) updates.desktopUrl = variants.desktopUrl;

    if (Object.keys(updates).length > 0) {
      await db
        .update(wallpapers)
        .set(updates as Record<string, unknown>)
        .where(eq(wallpapers.id, wallpaperId));
    }
  }

  /**
   * Full pipeline: generate variants from an image buffer, then update the DB record.
   * Returns the variant URLs.
   */
  async processWallpaper(
    imageBuffer: Buffer,
    originalPath: string,
    wallpaperId: number,
  ): Promise<ThumbnailResult> {
    const variants = await this.generateVariants(imageBuffer, originalPath);
    await this.updateWallpaperVariants(wallpaperId, variants);
    return variants;
  }
}

/** Singleton export */
export const thumbnailService = new ThumbnailService();
