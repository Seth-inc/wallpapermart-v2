import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { generationService } from "@/lib/services/GenerationService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * POST /api/admin/generate
 *
 * Admin-only endpoint to trigger AI wallpaper generation.
 * Body: { count, category, style, model }
 */
async function generateHandler(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json();
    const count = Math.min(Math.max(body.count ?? 1, 1), 10);
    const category = body.category || "Abstract";
    const style = body.style || undefined;
    const model = body.model || "stable-diffusion-xl";

    const results = await generationService.generateBatch({
      model,
      category,
      style,
      count,
    });

    const succeeded = results.filter((r) => r.success);
    const failed = results.filter((r) => !r.success);

    return NextResponse.json({
      results,
      summary: {
        total: results.length,
        succeeded: succeeded.length,
        failed: failed.length,
      },
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/generate", requestId });
    return NextResponse.json(
      { error: "Generation request failed" },
      { status: 500 },
    );
  }
}

export const POST = withRateLimit("admin", generateHandler);
