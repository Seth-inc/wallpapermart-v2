import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { collectionsService } from "@/lib/services/CollectionsService";
import { monitoring } from "@/lib/monitoring";

/**
 * Resolve a route parameter into a numeric collection id. Accepts either a
 * numeric id or a slug (looked up via the service).
 */
async function resolveCollectionId(param: string): Promise<number | null> {
  if (/^\d+$/.test(param)) return parseInt(param, 10);
  const { collection } = await collectionsService.getCollectionBySlug(param, null);
  return collection ? collection.id : null;
}

/**
 * GET /api/collections/[slug]
 *
 * Returns a collection (public, or private to its owner) along with its
 * approved wallpapers, ordered by position.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { slug } = await params;
    const session = await getSession();
    const viewerId = session?.id ?? null;

    const { collection, isOwner } = await collectionsService.getCollectionBySlug(
      slug,
      viewerId,
    );

    if (!collection) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "24");

    const wallpapersResult = await collectionsService.getWallpapers(collection.id, {
      page,
      limit,
    });

    return NextResponse.json({
      collection,
      isOwner,
      wallpapers: wallpapersResult.wallpapers,
      total: wallpapersResult.total,
      page: wallpapersResult.page,
      totalPages: wallpapersResult.totalPages,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections/[slug]", requestId });
    return NextResponse.json({ error: "Failed to fetch collection" }, { status: 500 });
  }
}

/**
 * PATCH /api/collections/[slug]
 *
 * Rename, edit the description, or toggle visibility.
 * Body: { name?, description?, isPublic? } — ownership required.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { slug: id } = await params;
    const collectionId = await resolveCollectionId(id);
    if (!collectionId || collectionId < 1) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const input: { name?: string; description?: string | null; isPublic?: boolean } = {};
    if (body.name !== undefined) {
      if (typeof body.name !== "string") {
        return NextResponse.json({ error: "name must be a string" }, { status: 400 });
      }
      input.name = body.name;
    }
    if (body.description !== undefined) {
      if (body.description !== null && typeof body.description !== "string") {
        return NextResponse.json({ error: "description must be a string or null" }, { status: 400 });
      }
      input.description = body.description;
    }
    if (body.isPublic !== undefined) {
      if (typeof body.isPublic !== "boolean") {
        return NextResponse.json({ error: "isPublic must be a boolean" }, { status: 400 });
      }
      input.isPublic = body.isPublic;
    }

    if (Object.keys(input).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const updated = await collectionsService.update(session.id, collectionId, input);
    if (!updated) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    return NextResponse.json({ collection: updated });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections/[slug]", requestId });
    const message = error instanceof Error ? error.message : "Failed to update collection";
    const status = message.includes("required") || message.includes("characters") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

/**
 * DELETE /api/collections/[slug]
 *
 * Delete the collection and its wallpaper links. Ownership required.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { slug: id } = await params;
    const collectionId = await resolveCollectionId(id);
    if (!collectionId || collectionId < 1) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    const deleted = await collectionsService.remove(session.id, collectionId);
    if (!deleted) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections/[slug]", requestId });
    return NextResponse.json({ error: "Failed to delete collection" }, { status: 500 });
  }
}
