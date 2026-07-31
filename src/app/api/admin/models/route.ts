import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { aiProviderManager } from "@/lib/ai/providers";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/admin/models
 *
 * Returns provider health plus per-model availability. `?deep=1` runs live
 * provider probes (free checks only).
 */
export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const deep = req.nextUrl.searchParams.get("deep") === "1";
    const providers = await aiProviderManager.getHealth(deep);
    const models = aiProviderManager.getAvailableModels();
    return NextResponse.json({ providers, models });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/models", requestId });
    return NextResponse.json({ error: "Failed to load AI models" }, { status: 500 });
  }
}
