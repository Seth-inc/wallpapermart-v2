import { NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers, categories, collections, collectionWallpapers, users } from "@/db/schema";
import { SEED_WALLPAPERS, SEED_CATEGORIES, SEED_COLLECTIONS, ADMIN_EMAIL } from "@/lib/seed-data";
import { sql } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function POST() {
  try {
    // Check if already seeded
    const existing = await db.select({ count: sql<number>`count(*)` }).from(wallpapers);
    if (existing[0] && Number(existing[0].count) > 0) {
      return NextResponse.json({ message: "Already seeded", count: Number(existing[0].count) });
    }

    // Create admin user
    const hash = await bcrypt.hash("admin123", 10);
    const adminUsers = await db.insert(users).values({
      email: ADMIN_EMAIL,
      username: "admin",
      passwordHash: hash,
      displayName: "WallpaperMart Admin",
      isAdmin: true,
    }).returning();

    // Seed categories
    for (const cat of SEED_CATEGORIES) {
      await db.insert(categories).values(cat).onConflictDoNothing();
    }

    // Seed wallpapers
    const insertedWallpapers = [];
    for (const w of SEED_WALLPAPERS) {
      const res = await db.insert(wallpapers).values({
        title: w.title,
        slug: w.slug,
        description: w.description,
        imageUrl: w.imageUrl,
        thumbnailUrl: w.thumbnailUrl,
        originalWidth: w.originalWidth,
        originalHeight: w.originalHeight,
        category: w.category,
        tags: w.tags,
        colors: w.colors,
        creatorName: w.creatorName,
        isAiGenerated: w.isAiGenerated || false,
        aiModel: w.aiModel || null,
        isFeatured: w.isFeatured || false,
        views: w.views || 0,
        downloads: w.downloads || 0,
        likes: w.likes || 0,
        status: "approved",
        source: w.isAiGenerated ? "ai" : "stock",
      }).returning();
      insertedWallpapers.push(res[0]);
    }

    // Seed collections
    for (const col of SEED_COLLECTIONS) {
      const colRes = await db.insert(collections).values({
        name: col.name,
        slug: col.slug,
        description: col.description,
        coverImage: insertedWallpapers[0]?.imageUrl,
        wallpaperCount: 0,
        isPublic: true,
        userId: adminUsers[0]?.id,
      }).returning();

      // Add a few wallpapers to each collection
      const numToAdd = Math.min(4, insertedWallpapers.length);
      const startIdx = Math.floor(Math.random() * (insertedWallpapers.length - numToAdd));
      for (let i = startIdx; i < startIdx + numToAdd; i++) {
        const wp = insertedWallpapers[i];
        if (wp && colRes[0]) {
          await db.insert(collectionWallpapers).values({
            collectionId: colRes[0].id,
            wallpaperId: wp.id,
          });
        }
      }

      if (colRes[0]) {
        await db.execute(
          sql`UPDATE collections SET wallpaper_count = ${numToAdd} WHERE id = ${colRes[0].id}`
        );
      }
    }

    // Update category wallpaper counts
    await db.execute(sql`
      UPDATE categories SET wallpaper_count = (
        SELECT COUNT(*) FROM wallpapers WHERE wallpapers.category = categories.name AND wallpapers.status = 'approved'
      )
    `);

    return NextResponse.json({ message: "Seeded successfully", wallpapers: insertedWallpapers.length });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "Seed failed", details: String(error) }, { status: 500 });
  }
}
