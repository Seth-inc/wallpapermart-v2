import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { userService } from "@/lib/services/UserService";
import { validateImage } from "@/lib/validation";
import { storage } from "@/lib/storage";
import { monitoring } from "@/lib/monitoring";
import crypto from "node:crypto";

type ImageKind = "avatar" | "cover";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

/**
 * POST /api/users/me/image
 *
 * Upload (or replace) the current user's avatar or cover image.
 * Multipart form fields: `file` (the image) and `kind` ("avatar" | "cover").
 *
 * The previous file is deleted from storage so stale media never lingers.
 */
export async function POST(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const form = await req.formData();
    const kindRaw = (form.get("kind") as string) ?? "";
    const kind: ImageKind = kindRaw === "cover" ? "cover" : "avatar";

    const file = form.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "File is required" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Avatars are small; covers can be wider. Both far below wallpaper limits.
    const validation = await validateImage(buffer, file.type, {
      minDimension: kind === "avatar" ? 64 : 400,
      maxBytes: kind === "avatar" ? 5 * 1024 * 1024 : 10 * 1024 * 1024,
      maxAspectRatio: kind === "avatar" ? 2 : 5,
    });
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error ?? "Invalid image" }, { status: 400 });
    }

    const ext = EXT_BY_MIME[file.type] ?? ".jpg";
    const filename = `${session.id}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    const storagePath = `${kind === "avatar" ? "avatars" : "covers"}/${filename}`;
    const url = await storage.save(buffer, storagePath);

    // Remove the old file (best effort) after the new one is in place.
    const current = await userService.getUserById(session.id);
    const oldUrl = kind === "avatar" ? current?.avatar : current?.coverImage;
    if (oldUrl && oldUrl !== url) {
      storage.delete(oldUrl).catch(() => {});
    }

    const updated = await userService.setImage(session.id, kind === "avatar" ? "avatar" : "coverImage", url);
    if (!updated) {
      storage.delete(url).catch(() => {});
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/users/me/image", requestId });
    return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
  }
}

/**
 * DELETE /api/users/me/image?kind=avatar|cover
 *
 * Remove the current user's avatar or cover image.
 */
export async function DELETE(req: NextRequest) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const kindRaw = searchParams.get("kind") ?? "avatar";
    const kind: ImageKind = kindRaw === "cover" ? "cover" : "avatar";
    const column = kind === "avatar" ? "avatar" : "coverImage";

    const current = await userService.getUserById(session.id);
    const oldUrl = kind === "avatar" ? current?.avatar : current?.coverImage;

    if (oldUrl) {
      storage.delete(oldUrl).catch(() => {});
    }

    const updated = await userService.setImage(session.id, column, null);
    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/users/me/image", requestId });
    return NextResponse.json({ error: "Failed to remove image" }, { status: 500 });
  }
}
