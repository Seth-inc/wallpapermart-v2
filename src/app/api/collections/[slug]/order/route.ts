import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { collectionsService } from "@/lib/services/CollectionsService";
import { monitoring } from "@/lib/monitoring";

/**
 * PUT /api/collections/[slug]/order
 *
 * Reorder the wallpapers within a collection.
 * Body: { wallpaperIds: number[] } — must be a permutation of the current
 * members, from first to last. Ownership required.
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { slug } = await params;
    const collectionId = parseInt(slug);
    if (!collectionId || collectionId < 1) {
      return NextResponse.json({ error: "Invalid collection id" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    if (!Array.isArray(body.wallpaperIds) || body.wallpaperIds.some((x: unknown) => !Number.isInteger(x))) {
      return NextResponse.json({ error: "wallpaperIds[] is required" }, { status: 400 });
    }
    const wallpaperIds: number[] = body.wallpaperIds.map((x: number) => Number(x));

    const reordered = await collectionsService.reorder(
      session.id,
      collectionId,
      wallpaperIds,
    );
    if (!reordered) {
      return NextResponse.json(
        { error: "Collection not found or wallpaperIds are not a valid ordering" },
        { status: 400 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections/[slug]/order", requestId });
    return NextResponse.json({ error: "Failed to reorder collection" }, { status: 500 });
  }
}
