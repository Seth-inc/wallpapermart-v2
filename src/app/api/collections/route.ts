import { NextResponse } from "next/server";
import { db } from "@/db";
import { collections } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const results = await db
      .select()
      .from(collections)
      .orderBy(desc(collections.createdAt));

    return NextResponse.json({ collections: results });
  } catch (error) {
    console.error("Collections GET error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
