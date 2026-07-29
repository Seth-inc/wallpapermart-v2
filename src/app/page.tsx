import { db } from "@/db";
import { wallpapers, categories, collections } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import HomeClient from "./HomeClient";

export const dynamic = "force-dynamic";

async function getData() {
  try {
    const hasData = await db.select({ count: sql<number>`count(*)` }).from(wallpapers);
    if (Number(hasData[0]?.count) === 0) {
      // Auto-seed
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
      try {
        await fetch(`${baseUrl}/api/seed`, { method: "POST" });
      } catch {
        // Seed inline if fetch fails
      }
    }
  } catch {
    // Tables may not exist yet
  }

  try {
    const trending = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.status, "approved"))
      .orderBy(desc(wallpapers.views))
      .limit(8);

    const newest = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.status, "approved"))
      .orderBy(desc(wallpapers.createdAt))
      .limit(8);

    const featured = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.isFeatured, true))
      .orderBy(desc(wallpapers.downloads))
      .limit(8);

    const aiWallpapers = await db
      .select()
      .from(wallpapers)
      .where(eq(wallpapers.isAiGenerated, true))
      .orderBy(desc(wallpapers.downloads))
      .limit(8);

    const allCategories = await db
      .select()
      .from(categories)
      .orderBy(desc(categories.wallpaperCount));

    const allCollections = await db
      .select()
      .from(collections)
      .orderBy(desc(collections.createdAt))
      .limit(6);

    const stats = await db
      .select({
        totalWallpapers: sql<number>`count(*)`,
        totalDownloads: sql<number>`COALESCE(sum(downloads), 0)`,
        totalViews: sql<number>`COALESCE(sum(views), 0)`,
      })
      .from(wallpapers)
      .where(eq(wallpapers.status, "approved"));

    return {
      trending,
      newest,
      featured,
      aiWallpapers,
      categories: allCategories,
      collections: allCollections,
      stats: {
        totalWallpapers: Number(stats[0]?.totalWallpapers || 0),
        totalDownloads: Number(stats[0]?.totalDownloads || 0),
        totalViews: Number(stats[0]?.totalViews || 0),
      },
    };
  } catch {
    return {
      trending: [],
      newest: [],
      featured: [],
      aiWallpapers: [],
      categories: [],
      collections: [],
      stats: { totalWallpapers: 0, totalDownloads: 0, totalViews: 0 },
    };
  }
}

export default async function HomePage() {
  const data = await getData();
  return <HomeClient data={data} />;
}
