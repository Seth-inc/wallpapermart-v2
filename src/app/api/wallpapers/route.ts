import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { uploadService } from "@/lib/services/UploadService";
import { wallpaperService } from "@/lib/services/WallpaperService";
import { monitoring } from "@/lib/monitoring";
import { logAfterRequest } from "@/lib/monitoring/timing";
import { withRateLimit } from "@/lib/rate-limit";

/** Server-authoritative input caps for the upload form. */
const MAX_TITLE_LENGTH = 300; // matches wallpapers.title varchar(300)
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_TAGS = 20;

export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  const timing = logAfterRequest({ route: "/api/wallpapers", requestId });
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort") || "latest";
    const featured = searchParams.get("featured");
    const aiOnly = searchParams.get("ai");
    const creatorIdParam = searchParams.get("creatorId");
    const color = searchParams.get("color");
    const orientation = searchParams.get("orientation");
    const aspect = searchParams.get("aspect");
    const minWidthParam = searchParams.get("minWidth");
    const creator = searchParams.get("creator");

    const result = await wallpaperService.getWallpapers({
      page,
      limit,
      category,
      search,
      sort,
      featured,
      aiOnly,
      creatorId: creatorIdParam ? parseInt(creatorIdParam) : null,
      color,
      orientation,
      aspect,
      minWidth: minWidthParam ? parseInt(minWidthParam) : null,
      creator,
    });

    timing.success();
    return NextResponse.json(result);
  } catch (error) {
    timing.failure(500);
    monitoring.reportError(error, { route: "/api/wallpapers", requestId });
    return NextResponse.json({ error: "Failed to fetch wallpapers" }, { status: 500 });
  }
}

/**
 * POST — Upload a new wallpaper.
 *
 * Accepts multipart/form-data with the image file and metadata fields.
 * Requires authentication.  Server-authoritative validation via sharp.
 */
async function uploadHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;

  // 1. Verify authentication
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const form = await req.formData();

    const file = form.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    // 2. Server-authoritative input caps (client values are never trusted)
    const title = (form.get("title") as string)?.trim();
    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }
    if (title.length > MAX_TITLE_LENGTH) {
      return NextResponse.json(
        { error: `Title must be at most ${MAX_TITLE_LENGTH} characters` },
        { status: 400 },
      );
    }

    const category = (form.get("category") as string)?.trim();
    if (!category) {
      return NextResponse.json({ error: "Category is required" }, { status: 400 });
    }

    const description = ((form.get("description") as string) || "").trim() || null;
    if (description && description.length > MAX_DESCRIPTION_LENGTH) {
      return NextResponse.json(
        { error: `Description must be at most ${MAX_DESCRIPTION_LENGTH} characters` },
        { status: 400 },
      );
    }

    const tagsRaw = (form.get("tags") as string) || "";
    const tagCount = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean).length;
    if (tagCount > MAX_TAGS) {
      return NextResponse.json(
        { error: `At most ${MAX_TAGS} tags are allowed` },
        { status: 400 },
      );
    }

    // Convert file to buffer for server-side validation
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await uploadService.handleUpload({
      file: buffer,
      mimeType: file.type,
      title,
      description,
      category,
      tags: tagsRaw,
      isAiGenerated: form.get("isAiGenerated") === "true",
      source: "user",
      creatorId: session.id,
      creatorName: session.username,
    });

    return NextResponse.json(result.wallpaper, { status: 201 });
  } catch (error: unknown) {
    monitoring.reportError(error, { route: "/api/wallpapers", requestId });
    const message =
      error && typeof error === "object" && "message" in error
        ? (error as Error).message
        : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export const POST = withRateLimit("upload", uploadHandler);
