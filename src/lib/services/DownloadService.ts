import sharp from "sharp";
import { db } from "@/db";
import { wallpapers, downloadLogs } from "@/db/schema";
import { eq, and, desc, sql, getTableColumns } from "drizzle-orm";
import { storage } from "@/lib/storage";
import { analyticsService } from "@/lib/services/AnalyticsService";

export type DownloadVariant = "original" | "desktop" | "mobile" | "preview";
export type DownloadFormat = "original" | "webp" | "jpeg" | "png";

export interface DownloadOptions {
  userId?: number;
  visitorId?: string;
  ipAddress: string;
  variant?: DownloadVariant;
  format?: DownloadFormat;
}

export interface DownloadResult {
  buffer: Buffer;
  contentType: string;
  filename: string;
  downloads: number;
  variant: DownloadVariant;
  format: DownloadFormat;
}

export interface DownloadHistoryItem {
  id: number;
  downloadedAt: Date;
  wallpaperId: number;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  imageUrl: string;
}

export interface DownloadHistoryPage {
  downloads: DownloadHistoryItem[];
  total: number;
  page: number;
  totalPages: number;
}

/** Display labels for the variant selector. */
export const VARIANT_LABELS: Record<DownloadVariant, string> = {
  original: "Original",
  desktop: "Desktop",
  mobile: "Mobile",
  preview: "Preview",
};

const CONTENT_TYPES: Record<string, string> = {
  webp: "image/webp",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
};

/**
 * DownloadService — records downloads and prepares real download payloads.
 *
 * Rate limiting is handled by the hybrid limiter (rule "download": 30 per
 * 10 minutes per user/IP) at the route layer. This service picks the
 * variant, streams the bytes from storage, optionally converts the format
 * with Sharp, and records the download + analytics.
 */
export class DownloadService {
  /**
   * Prepare a downloadable payload for a wallpaper: resolve the variant
   * source, fetch its bytes, optionally convert the format, and record the
   * download. Returns null when the wallpaper does not exist.
   */
  async prepareDownload(
    slug: string,
    options: DownloadOptions,
  ): Promise<DownloadResult | null> {
    const [wallpaper] = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.slug, slug))
      .limit(1);
    if (!wallpaper) return null;

    const variant: DownloadVariant = options.variant ?? "original";
    const sourceUrl = this.variantSourceUrl(wallpaper, variant);

    // Fetch source bytes from storage (works for local and R2 providers).
    let buffer = await storage.get(sourceUrl);

    // Determine the source format from the URL extension.
    const sourceExt = this.extensionOf(sourceUrl);
    const requested: DownloadFormat = options.format ?? "original";
    const targetExt = requested === "original" ? sourceExt : requested;

    // Convert the format on the fly when it differs from the source.
    if (targetExt !== sourceExt) {
      const sharpInstance = sharp(buffer);
      if (targetExt === "png") {
        buffer = await sharpInstance.png().toBuffer();
      } else if (targetExt === "jpeg") {
        buffer = await sharpInstance.jpeg({ quality: 92 }).toBuffer();
      } else {
        buffer = await sharpInstance.webp({ quality: 92 }).toBuffer();
      }
    }

    const filename = `${slug}-${variant}.${targetExt}`;

    // Record the download.
    await db.insert(downloadLogs).values({
      wallpaperId: wallpaper.id,
      userId: options.userId ?? null,
      visitorId: options.visitorId ?? null,
      ipAddress: options.ipAddress,
    });

    analyticsService
      .recordEvent("download", {
        wallpaperId: wallpaper.id,
        userId: options.userId,
      })
      .catch(() => {});

    const [updated] = await db
      .update(wallpapers)
      .set({
        downloads: sql`${wallpapers.downloads} + 1`,
        lastDownload: new Date(),
      })
      .where(eq(wallpapers.id, wallpaper.id))
      .returning({ downloads: wallpapers.downloads });

    return {
      buffer,
      contentType: CONTENT_TYPES[targetExt] ?? "application/octet-stream",
      filename,
      downloads: updated?.downloads ?? wallpaper.downloads + 1,
      variant,
      format: requested,
    };
  }

  /**
   * A user's download history, newest first, paginated.
   */
  async getHistory(
    userId: number,
    options: { page?: number; limit?: number } = {},
  ): Promise<DownloadHistoryPage> {
    const page = Math.max(1, Math.floor(options.page ?? 1));
    const limit = Math.min(50, Math.max(1, Math.floor(options.limit ?? 24)));
    const offset = (page - 1) * limit;

    const rows = await db
      .select({
        ...getTableColumns(downloadLogs),
        total: sql<number>`count(*) OVER()::int`,
        title: wallpapers.title,
        slug: wallpapers.slug,
        thumbnailUrl: wallpapers.thumbnailUrl,
        imageUrl: wallpapers.imageUrl,
      })
      .from(downloadLogs)
      .innerJoin(wallpapers, eq(downloadLogs.wallpaperId, wallpapers.id))
      .where(eq(downloadLogs.userId, userId))
      .orderBy(desc(downloadLogs.downloadedAt))
      .limit(limit)
      .offset(offset);

    const total = rows[0]?.total ?? 0;
    return {
      downloads: rows.map(({ total: _t, ...rest }) => rest),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Resolve the source URL for a variant, falling back to the original.
   */
  private variantSourceUrl(
    wallpaper: typeof wallpapers.$inferSelect,
    variant: DownloadVariant,
  ): string {
    switch (variant) {
      case "desktop":
        return wallpaper.desktopUrl ?? wallpaper.imageUrl;
      case "mobile":
        return wallpaper.mobileUrl ?? wallpaper.imageUrl;
      case "preview":
        return wallpaper.previewUrl ?? wallpaper.imageUrl;
      default:
        return wallpaper.imageUrl;
    }
  }

  /** Extract the lowercase extension (without the dot) from a URL path. */
  private extensionOf(url: string): string {
    const clean = url.split("?")[0];
    const match = /\.([a-z0-9]{2,5})$/i.exec(clean);
    return match ? match[1].toLowerCase() : "jpg";
  }
}

/** Singleton export */
export const downloadService = new DownloadService();
