import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { isAdminRequest } from "@/lib/admin";

export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "all";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 20;
    const offset = (page - 1) * limit;

    let query = db.select().from(wallpapers).$dynamic();

    if (status !== "all") {
      query = query.where(eq(wallpapers.status, status as "pending" | "approved" | "rejected" | "archived" | "deleted"));
    }

    const results = await query.orderBy(desc(wallpapers.createdAt)).limit(limit).offset(offset);

    const countResult = await db.select({ count: sql<number>`count(*)` }).from(wallpapers);

    return NextResponse.json({
      wallpapers: results,
      total: Number(countResult[0]?.count || 0),
    });
  } catch (error) {
    console.error("Admin wallpapers error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, status, isFeatured } = body;

    if (!id) {
      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    if (status !== undefined) {
      await db.execute(
        sql`UPDATE wallpapers SET status = ${status}, updated_at = NOW() WHERE id = ${id}`
      );
    }

    if (isFeatured !== undefined) {
      await db.execute(
        sql`UPDATE wallpapers SET is_featured = ${isFeatured}, updated_at = NOW() WHERE id = ${id}`
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin update error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    await db.execute(sql`DELETE FROM wallpapers WHERE id = ${id}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin delete error:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
