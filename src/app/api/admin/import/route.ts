import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { getSession } from "@/lib/session";
import { uploadService, DuplicateError } from "@/lib/services/UploadService";
import { moderationService } from "@/lib/services/ModerationService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

const MAX_IMPORT_FILES = 20;
const MAX_TAGS = 20;

interface ImportResult {
  filename: string;
  status: "imported" | "duplicate" | "failed";
  wallpaperId?: number;
  slug?: string;
  error?: string;
}

/**
 * Derive a human title from an import filename, e.g.
 * "northern-lights-4k.jpg" -> "Northern Lights 4k".
 */
function titleFromFilename(filename: string): string {
  const base = filename
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!base) return "Untitled wallpaper";
  return base.slice(0, 300);
}

/**
 * POST /api/admin/import — Bulk import wallpapers.
 *
 * Multipart/form-data with multiple `files`, a shared `category`, optional
 * comma-separated `tags`, and `approve` ("true" = publish immediately,
 * bypassing the moderation queue).
 *
 * Each file flows through the same UploadService pipeline as a manual upload
 * (validation, storage, duplicate detection, metadata extraction, thumbnail
 * generation), so imports are subject to the exact same rules. Per-file
 * results are returned — one bad file never aborts the batch.
 */
async function importHandler(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;

  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const form = await req.formData();

    const files = form.getAll("files").filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ error: "At least one file is required" }, { status: 400 });
    }
    if (files.length > MAX_IMPORT_FILES) {
      return NextResponse.json(
        { error: `At most ${MAX_IMPORT_FILES} files per batch` },
        { status: 400 },
      );
    }

    const category = (form.get("category") as string)?.trim();
    if (!category) {
      return NextResponse.json({ error: "Category is required" }, { status: 400 });
    }
    if (category.length > 100) {
      return NextResponse.json({ error: "Category must be 100 characters or fewer" }, { status: 400 });
    }

    const tagsRaw = ((form.get("tags") as string) || "").trim();
    const tagCount = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean).length;
    if (tagCount > MAX_TAGS) {
      return NextResponse.json({ error: `At most ${MAX_TAGS} tags are allowed` }, { status: 400 });
    }

    const approveImmediately = form.get("approve") === "true";
    const session = await getSession();
    const creatorName = session?.username ?? "Admin";

    const results: ImportResult[] = [];

    for (const file of files) {
      const filename = file.name || "wallpaper.jpg";
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const result = await uploadService.handleUpload({
          file: buffer,
          mimeType: file.type,
          title: titleFromFilename(filename),
          category,
          tags: tagsRaw || undefined,
          source: "stock",
          creatorId: adminId,
          creatorName,
        });

        if (approveImmediately) {
          await moderationService.approve(result.wallpaper.id, adminId, "Bulk import");
        }

        results.push({
          filename,
          status: "imported",
          wallpaperId: result.wallpaper.id,
          slug: result.wallpaper.slug,
        });
      } catch (error) {
        if (error instanceof DuplicateError) {
          results.push({
            filename,
            status: "duplicate",
            error: error.message,
            slug: error.originalSlug,
          });
        } else {
          results.push({
            filename,
            status: "failed",
            error: error instanceof Error ? error.message : "Import failed",
          });
        }
      }
    }

    const imported = results.filter((r) => r.status === "imported").length;
    const duplicates = results.filter((r) => r.status === "duplicate").length;
    const failed = results.length - imported - duplicates;

    return NextResponse.json({ results, imported, duplicates, failed });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/import", requestId });
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}

export const POST = withRateLimit("admin", importHandler);
