import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { notificationService } from "@/lib/services/NotificationService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/notifications
 *
 * List the current user's notifications (newest first).
 * Requires authentication.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const result = await notificationService.getForUser(session.id, { page, limit });
    return NextResponse.json(result);
  } catch (error) {
    monitoring.reportError(error, { route: "/api/notifications", requestId });
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

/**
 * PATCH /api/notifications
 *
 * Mark one notification (or all) read.
 * Body: { id?: number } — when omitted, marks all read.
 */
export async function PATCH(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const id = body.id ? Number(body.id) : null;

    if (id) {
      const marked = await notificationService.markRead(session.id, id);
      if (!marked) {
        return NextResponse.json({ error: "Notification not found" }, { status: 404 });
      }
    } else {
      await notificationService.markAllRead(session.id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/notifications", requestId });
    return NextResponse.json({ error: "Failed to update notifications" }, { status: 500 });
  }
}

/**
 * DELETE /api/notifications
 *
 * Delete one notification.
 * Body: { id: number }
 */
export async function DELETE(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const deleted = await notificationService.delete(session.id, id);
    if (!deleted) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/notifications", requestId });
    return NextResponse.json({ error: "Failed to delete notification" }, { status: 500 });
  }
}
