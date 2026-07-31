import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { notificationService } from "@/lib/services/NotificationService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/notifications/unread
 *
 * Lightweight unread-count endpoint for the navbar badge.
 * Requires authentication.
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ unread: 0 });
    }
    const unread = await notificationService.getUnreadCount(session.id);
    return NextResponse.json({ unread });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/notifications/unread" });
    return NextResponse.json({ unread: 0 });
  }
}
