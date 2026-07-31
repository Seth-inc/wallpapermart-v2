import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";
import { isAdminRequest } from "@/lib/admin";
import { moderationService } from "@/lib/services/ModerationService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "all";
    const page = parseInt(searchParams.get("page") || "1");
    const search = searchParams.get("search") || undefined;
    const source = searchParams.get("source") || undefined;
    const creatorIdParam = searchParams.get("creatorId");
    const dateFrom = searchParams.get("dateFrom") || undefined;
    const dateTo = searchParams.get("dateTo") || undefined;
    const sort = searchParams.get("sort") || "newest";

    const result = await moderationService.getQueue({
      page,
      limit: 20,
      search,
      source,
      status,
      creatorId: creatorIdParam ? parseInt(creatorIdParam) : null,
      dateFrom: dateFrom ?? null,
      dateTo: dateTo ?? null,
      sort,
    });

    return NextResponse.json({
      wallpapers: result.items,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/wallpapers", requestId });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

async function patchHandler(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json();
    const { id, status, rejectReason } = body;

    if (!id) {
      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    // Use ModerationService for status changes (logs the action)
    if (status === "approved") {
      await moderationService.approve(id, adminId, rejectReason);
    } else if (status === "rejected") {
      if (!rejectReason) {
        return NextResponse.json({ error: "Reject reason is required" }, { status: 400 });
      }
      await moderationService.reject(id, adminId, rejectReason);
    } else if (status !== undefined) {
      // Other status changes (archived, etc.) — direct update
      await db.execute(
        sql`UPDATE wallpapers SET status = ${status}, updated_at = NOW() WHERE id = ${id}`,
      );
    }

    // Metadata edits (title/description/category/tags/colors/AI fields/featured).
    // Only fields present in the body are applied.
    const metadata = {
      title: body.title,
      description: body.description,
      category: body.category,
      tags: body.tags,
      colors: body.colors,
      aiPrompt: body.aiPrompt,
      aiModel: body.aiModel,
      isFeatured: body.isFeatured,
    };
    const hasMetadata = Object.values(metadata).some((v) => v !== undefined);

    if (hasMetadata) {
      await moderationService.updateMetadata(id, metadata);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/wallpapers", requestId });
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

async function deleteHandler(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json();
    const { id, reason } = body;

    if (!id) {
      return NextResponse.json({ error: "ID required" }, { status: 400 });
    }

    await moderationService.remove(id, adminId, reason);

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/wallpapers", requestId });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

/**
 * POST /api/admin/wallpapers — Bulk actions
 *
 * Body: { action: "approve" | "reject" | "delete" | "metadata", ids: number[], reason?: string, metadata?: {...} }
 */
async function postHandler(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json();
    const { action, ids, reason, metadata } = body;

    if (!action || !ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "action and ids[] are required" }, { status: 400 });
    }

    let count = 0;

    switch (action) {
      case "approve":
        count = await moderationService.bulkApprove(ids, adminId);
        break;
      case "reject":
        if (!reason) {
          return NextResponse.json({ error: "Reason is required for rejection" }, { status: 400 });
        }
        count = await moderationService.bulkReject(ids, adminId, reason);
        break;
      case "delete":
        count = await moderationService.bulkDelete(ids, adminId, reason);
        break;
      case "metadata":
        // Batch tagging / batch categorization / batch field editing. Only
        // fields present in `metadata` are applied to every selected id.
        if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
          return NextResponse.json({ error: "metadata object is required" }, { status: 400 });
        }
        count = await moderationService.bulkUpdateMetadata(ids, metadata);
        break;
      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }

    return NextResponse.json({ success: true, count });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/wallpapers", requestId });
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// Mutating admin actions are rate-limited (rule "admin": 30 / min).
export const PATCH = withRateLimit("admin", patchHandler);
export const DELETE = withRateLimit("admin", deleteHandler);
export const POST = withRateLimit("admin", postHandler);
