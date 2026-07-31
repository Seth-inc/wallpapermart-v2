import { db } from "@/db";
import { wallpapers, downloadLogs } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { analyticsService } from "@/lib/services/AnalyticsService";

export interface DownloadResult {
  downloadUrl: string;
  downloads: number;
  variant: string;
}

/**
 * DownloadService — tracks downloads with history.
 *
 * Rate limiting is handled by the hybrid limiter (Module E, rule "download":
 * 30 per 10 minutes per user/IP) at the route layer; this service only
 * records the download and its analytics. All downloads are logged.
 */
export class DownloadService {
  /**
   * Record a download and return the best variant URL for the wallpaper.
   *
   * @param slug  Wallpaper slug
   * @param options  Download context
   * @returns  Download URL, updated count, and variant used
   */
  async processDownload(
    slug: string,
    options: {
      userId?: number;
      visitorId?: string;
      ipAddress: string;
      variant?: "original" | "desktop" | "mobile" | "preview";
    },
  ): Promise<DownloadResult | null> {
    const [wallpaper] = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.slug, slug))
      .limit(1);

    if (!wallpaper) return null;

    // Determine the best variant URL
    const variant = options.variant ?? "original";
    let downloadUrl = wallpaper.imageUrl;

    switch (variant) {
      case "desktop":
        downloadUrl = wallpaper.desktopUrl ?? wallpaper.imageUrl;
        break;
      case "mobile":
        downloadUrl = wallpaper.mobileUrl ?? wallpaper.imageUrl;
        break;
      case "preview":
        downloadUrl = wallpaper.previewUrl ?? wallpaper.imageUrl;
        break;
    }

    // Log the download
    await db.insert(downloadLogs).values({
      wallpaperId: wallpaper.id,
      userId: options.userId ?? null,
      visitorId: options.visitorId ?? null,
      ipAddress: options.ipAddress,
    });

    // Track analytics event
    analyticsService.recordEvent("download", {
      wallpaperId: wallpaper.id,
      userId: options.userId,
    }).catch(() => {});

    // Increment download count and update lastDownload timestamp
    const [updated] = await db
      .update(wallpapers)
      .set({
        downloads: sql`${wallpapers.downloads} + 1`,
        lastDownload: new Date(),
      })
      .where(eq(wallpapers.id, wallpaper.id))
      .returning({ downloads: wallpapers.downloads });

    return {
      downloadUrl,
      downloads: updated?.downloads ?? wallpaper.downloads + 1,
      variant,
    };
  }

  /**
   * Get download stats for a wallpaper.
   */
  async getWallpaperStats(wallpaperId: number): Promise<{
    total: number;
    uniqueIps: number;
    lastDownload: Date | null;
  }> {
    const [totalResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(downloadLogs)
      .where(eq(downloadLogs.wallpaperId, wallpaperId));

    const [uniqueResult] = await db
      .select({ count: sql<number>`count(DISTINCT ip_address)::int` })
      .from(downloadLogs)
      .where(eq(downloadLogs.wallpaperId, wallpaperId));

    const [lastResult] = await db
      .select({ lastDownload: downloadLogs.downloadedAt })
      .from(downloadLogs)
      .where(eq(downloadLogs.wallpaperId, wallpaperId))
      .orderBy(sql`${downloadLogs.downloadedAt} DESC`)
      .limit(1);

    return {
      total: totalResult?.count ?? 0,
      uniqueIps: uniqueResult?.count ?? 0,
      lastDownload: lastResult?.lastDownload ?? null,
    };
  }
}

/** Singleton export */
export const downloadService = new DownloadService();
