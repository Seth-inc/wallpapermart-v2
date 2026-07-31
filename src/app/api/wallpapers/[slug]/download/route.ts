import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getVisitorId } from "@/lib/visitor";
import { cookies } from "next/headers";
import { downloadService } from "@/lib/services/DownloadService";
import type { DownloadVariant, DownloadFormat } from "@/lib/services/DownloadService";
import { monitoring } from "@/lib/monitoring";
import { getClientIp, withRateLimit } from "@/lib/rate-limit";

const VARIANTS: DownloadVariant[] = ["original", "desktop", "mobile", "preview"];
const FORMATS: DownloadFormat[] = ["original", "webp", "jpeg", "png"];

/**
 * GET /api/wallpapers/[slug]/download?variant=...&format=...
 *
 * Real download endpoint: streams the image bytes with a Content-Disposition
 * attachment header (so the browser saves the file), records the download,
 * and returns the updated count in an `X-Download-Count` header.
 *
 * Rate limit: 30 downloads per 10 minutes (per user, or per IP when
 * anonymous) — enforced by the hybrid limiter (Module E).
 */
async function downloadHandler(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { slug } = await params;
    const { searchParams } = new URL(req.url);

    const variantParam = searchParams.get("variant") ?? "original";
    const formatParam = searchParams.get("format") ?? "original";
    const variant: DownloadVariant = VARIANTS.includes(variantParam as DownloadVariant)
      ? (variantParam as DownloadVariant)
      : "original";
    const format: DownloadFormat = FORMATS.includes(formatParam as DownloadFormat)
      ? (formatParam as DownloadFormat)
      : "original";

    const ipAddress = getClientIp(req);
    const session = await getSession();
    const cookieStore = await cookies();
    const { visitorId } = getVisitorId(cookieStore, session?.id ?? null);

    const result = await downloadService.prepareDownload(slug, {
      userId: session?.id,
      visitorId,
      ipAddress,
      variant,
      format,
    });

    if (!result) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(result.buffer), {
      headers: {
        "Content-Type": result.contentType,
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Content-Length": String(result.buffer.length),
        "Cache-Control": "no-store",
        "X-Download-Count": String(result.downloads),
      },
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/wallpapers/[slug]/download", requestId });
    return NextResponse.json({ error: "Download failed" }, { status: 500 });
  }
}

/**
 * POST /api/wallpapers/[slug]/download
 *
 * Legacy JSON endpoint: records the download and returns the updated count
 * plus the chosen variant, without streaming bytes. Kept for API stability;
 * new clients should use the GET endpoint for real downloads.
 */
async function recordHandler(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { slug } = await params;
    const ipAddress = getClientIp(req);
    const session = await getSession();
    const cookieStore = await cookies();
    const { visitorId } = getVisitorId(cookieStore, session?.id ?? null);

    const result = await downloadService.prepareDownload(slug, {
      userId: session?.id,
      visitorId,
      ipAddress,
    });

    if (!result) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      filename: result.filename,
      downloads: result.downloads,
      variant: result.variant,
      format: result.format,
      contentType: result.contentType,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/wallpapers/[slug]/download", requestId });
    return NextResponse.json({ error: "Download failed" }, { status: 500 });
  }
}

export const GET = withRateLimit("download", downloadHandler);
export const POST = withRateLimit("download", recordHandler);
