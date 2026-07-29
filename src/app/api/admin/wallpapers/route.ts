import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { wallpapers, users } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";

async function verifyAdmin(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get("auth_token")?.value;
  if (!token) return false;
  
  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    const id = decoded?.id;
    if (!id || typeof id !== "number") return false;
    
    const result = await db
      .select({ isAdmin: users.isAdmin })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    
    return result[0]?.isAdmin === true;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const isAdmin = await verifyAdmin(req);
  if (!isAdmin) {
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
  const isAdmin = await verifyAdmin(req);
  if (!isAdmin) {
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
  const isAdmin = await verifyAdmin(req);
  if (!isAdmin) {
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
