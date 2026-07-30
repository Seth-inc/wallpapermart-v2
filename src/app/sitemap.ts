import { db } from "@/db";
import { wallpapers, categories } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://wallpapermart.com";

/**
 * Regenerate sitemap every 4 hours via ISR.
 * Falls back to static pages only when the database isn't available
 * (e.g. during build without DATABASE_URL set).
 */
export const revalidate = 14400;

/**
 * Dynamic sitemap — includes all approved wallpapers and category pages.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static pages (always available)
  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/explore`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/trending`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE_URL}/upload`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE_URL}/ai-gallery`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
  ];

  // Database-backed pages — gracefully degrade if DB is unavailable
  try {
    const [approvedWallpapers, allCategories] = await Promise.all([
      db
        .select({ slug: wallpapers.slug, updatedAt: wallpapers.updatedAt })
        .from(wallpapers)
        .where(eq(wallpapers.status, "approved")),
      db
        .select({ slug: categories.slug })
        .from(categories),
    ]);

    const wallpaperPages: MetadataRoute.Sitemap = approvedWallpapers.map((wp) => ({
      url: `${BASE_URL}/wallpaper/${wp.slug}`,
      lastModified: wp.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));

    const categoryPages: MetadataRoute.Sitemap = allCategories.map((cat) => ({
      url: `${BASE_URL}/categories?category=${cat.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    }));

    return [...staticPages, ...wallpaperPages, ...categoryPages];
  } catch {
    // Graceful fallback during build — return only static pages
    return staticPages;
  }
}
