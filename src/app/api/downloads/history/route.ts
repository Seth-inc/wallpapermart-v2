import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { downloadService } from "@/lib/services/DownloadService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/downloads/history?page=1&limit=24
 *
 * The current user's download history (newest first). Requires
 * authentication — anonymous visitors have no history.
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
    const limit = parseInt(searchParams.get("limit") || "24");

    const history = await downloadService.getHistory(session.id, { page, limit });

    return NextResponse.json(history);
  } catch (error) {
    monitoring.reportError(error, { route: "/api/downloads/history", requestId });
    return NextResponse.json({ error: "Failed to fetch download history" }, { status: 500 });
  }
}
