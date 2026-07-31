import { db } from "@/db";
import { wallpapers, categories, collections } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import HomeClient from "./HomeClient";

// ISR: regenerate at most every 5 minutes so the homepage stays fresh
// without paying a full query set on every visit.
export const revalidate = 300;

async function getData() {
  try {
    // All seven queries run concurrently — the homepage is a read-only fan-out.
    const [
      trending,
      newest,
      featured,
      aiWallpapers,
      allCategories,
      allCollections,
      stats,
    ] = await Promise.all([
      db
        .select()
        .from(wallpapers)
        .where(eq(wallpapers.status, "approved"))
        .orderBy(desc(wallpapers.views))
        .limit(8),
      db
        .select()
        .from(wallpapers)
        .where(eq(wallpapers.status, "approved"))
        .orderBy(desc(wallpapers.createdAt))
        .limit(8),
      db
        .select()
        .from(wallpapers)
        .where(eq(wallpapers.isFeatured, true))
        .orderBy(desc(wallpapers.downloads))
        .limit(8),
      db
        .select()
        .from(wallpapers)
        .where(eq(wallpapers.isAiGenerated, true))
        .orderBy(desc(wallpapers.downloads))
        .limit(8),
      db
        .select()
        .from(categories)
        .orderBy(desc(categories.wallpaperCount)),
      db
        .select()
        .from(collections)
        .orderBy(desc(collections.createdAt))
        .limit(6),
      db
        .select({
          totalWallpapers: sql<number>`count(*)`,
          totalDownloads: sql<number>`COALESCE(sum(downloads), 0)`,
          totalViews: sql<number>`COALESCE(sum(views), 0)`,
        })
        .from(wallpapers)
        .where(eq(wallpapers.status, "approved")),
    ]);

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
