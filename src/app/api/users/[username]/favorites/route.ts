import { NextRequest, NextResponse } from "next/server";
import { userService } from "@/lib/services/UserService";
import { favoriteService } from "@/lib/services/FavoriteService";
import { monitoring } from "@/lib/monitoring";

/**
 * GET /api/users/[username]/favorites
 *
 * The wallpapers a user has liked. Favorites are keyed by the owner's
 * authenticated visitor id (`user_{id}`), so we resolve the profile owner
 * and read their like rows. Only approved wallpapers are returned.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const requestId = req.headers.get("x-request-id") ?? undefined;
  try {
    const { username } = await params;
    const user = await userService.getPublicProfile(username);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const wallpapers = await favoriteService.getLikedWallpapers(`user_${user.id}`);
    return NextResponse.json({ wallpapers });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/users/[username]/favorites", requestId });
    return NextResponse.json({ error: "Failed to fetch favorites" }, { status: 500 });
  }
}
