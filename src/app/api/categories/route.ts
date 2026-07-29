import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const results = await db
      .select()
      .from(categories)
      .orderBy(desc(categories.wallpaperCount));

    return NextResponse.json({ categories: results });
  } catch (error) {
    console.error("Categories GET error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
