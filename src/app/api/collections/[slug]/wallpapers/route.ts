import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { collectionsService } from "@/lib/services/CollectionsService";
import { monitoring } from "@/lib/monitoring";

/**
 * POST /api/collections/[slug]/wallpapers
 *
 * Add a wallpaper to a collection. Body: { wallpaperId } — ownership required.
 */
export async function POST(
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
    const wallpaperId = parseInt(body.wallpaperId);
    if (!wallpaperId || wallpaperId < 1) {
      return NextResponse.json({ error: "wallpaperId is required" }, { status: 400 });
    }

    const added = await collectionsService.addWallpaper(
      session.id,
      collectionId,
      wallpaperId,
    );
    if (!added) {
      return NextResponse.json(
        { error: "Collection not found or wallpaper is not available" },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections/[slug]/wallpapers", requestId });
    return NextResponse.json({ error: "Failed to add wallpaper" }, { status: 500 });
  }
}

/**
 * DELETE /api/collections/[slug]/wallpapers
 *
 * Remove a wallpaper from a collection. Body: { wallpaperId } — ownership required.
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

    const { slug } = await params;
    const collectionId = parseInt(slug);
    if (!collectionId || collectionId < 1) {
      return NextResponse.json({ error: "Invalid collection id" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const wallpaperId = parseInt(body.wallpaperId);
    if (!wallpaperId || wallpaperId < 1) {
      return NextResponse.json({ error: "wallpaperId is required" }, { status: 400 });
    }

    const removed = await collectionsService.removeWallpaper(
      session.id,
      collectionId,
      wallpaperId,
    );
    if (!removed) {
      return NextResponse.json({ error: "Collection not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections/[slug]/wallpapers", requestId });
    return NextResponse.json({ error: "Failed to remove wallpaper" }, { status: 500 });
  }
}
