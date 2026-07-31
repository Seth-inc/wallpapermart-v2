import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { collectionsService } from "@/lib/services/CollectionsService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/collections
 *
 * List public collections (community listing). Private collections are
 * never included here — owners see their own under /api/collections/mine.
 */
export async function GET(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const results = await collectionsService.getPublicCollections();
    return NextResponse.json({ collections: results });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections", requestId });
    return NextResponse.json({ error: "Failed to fetch collections" }, { status: 500 });
  }
}

/**
 * POST /api/collections
 *
 * Create a collection for the current user.
 * Body: { name, description?, isPublic? }
 */
export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json({ error: "Collection name is required" }, { status: 400 });
    }

    const collection = await collectionsService.create(session.id, {
      name: body.name,
      description: typeof body.description === "string" ? body.description : null,
      isPublic: typeof body.isPublic === "boolean" ? body.isPublic : true,
    });

    return NextResponse.json({ collection }, { status: 201 });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/collections", requestId });
    const message = error instanceof Error ? error.message : "Failed to create collection";
    const status = message.includes("required") || message.includes("characters") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
