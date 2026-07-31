import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getVisitorId } from "@/lib/visitor";
import { cookies } from "next/headers";
import { downloadService } from "@/lib/services/DownloadService";
import { monitoring } from "@/lib/monitoring";

/**
 * POST /api/wallpapers/[slug]/download
 *
 * Records a download with rate limiting. Returns the best image
 * variant URL for the requesting device.
 *
 * Rate limit: 30 downloads per 10 minutes per IP.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { slug } = await params;

    // Resolve IP from headers (handles proxies)
    const forwarded = req.headers.get("x-forwarded-for");
    const ipAddress = forwarded?.split(",")[0]?.trim() || "127.0.0.1";

    // Rate limit check
    const rateLimited = await downloadService.isRateLimited(ipAddress);
    if (rateLimited) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Try again later." },
        {
          status: 429,
          headers: { "Retry-After": "600" },
        },
      );
    }

    // Resolve user identity
    const session = await getSession();
    const cookieStore = await cookies();
    const { visitorId } = getVisitorId(cookieStore, session?.id ?? null);

    // Determine device variant (simple heuristic from User-Agent)
    const userAgent = req.headers.get("user-agent") || "";
    const isMobile = /mobile|android|iphone|ipad/i.test(userAgent);
    const variant = isMobile ? "mobile" : "desktop";

    // Process download
    const result = await downloadService.processDownload(slug, {
      userId: session?.id,
      visitorId,
      ipAddress,
      variant,
    });

    if (!result) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      downloadUrl: result.downloadUrl,
      downloads: result.downloads,
      variant: result.variant,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/wallpapers/[slug]/download", requestId });
    return NextResponse.json({ error: "Download failed" }, { status: 500 });
  }
}
