import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { aiProviderManager } from "@/lib/ai/providers";
import { monitoring } from "@/lib/monitoring";
import { parsePositiveInt } from "@/lib/validation";

/**
 * GET /api/admin/ai/usage
 *
 * Aggregated AI generation usage from ai_generation_logs.
 * `?days=N` (1–90, default 7) controls the reporting window.
 */
export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const days = parsePositiveInt(req.nextUrl.searchParams.get("days"), 7, 90);
    const usage = await aiProviderManager.getUsage(days);
    return NextResponse.json(usage);
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/ai/usage", requestId });
    return NextResponse.json({ error: "Failed to load AI usage" }, { status: 500 });
  }
}
