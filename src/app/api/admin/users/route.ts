import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { userService } from "@/lib/services/UserService";
import { monitoring } from "@/lib/monitoring";
import { withRateLimit } from "@/lib/rate-limit";

/**
 * GET /api/admin/users?page=&limit=&search=&adminOnly=&sort=
 * Admin-only list of users with search, pagination and sorting.
 */
export async function GET(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const search = searchParams.get("search") || undefined;
    const adminOnly = searchParams.get("adminOnly") === "true";
    const sort = searchParams.get("sort") || "newest";

    const result = await userService.listUsers({ page, limit, search, adminOnly, sort });

    return NextResponse.json({
      users: result.items,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/users", requestId });
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/users — { id, isAdmin }
 * Grant or revoke admin privileges. An admin cannot change their own role
 * (prevents locking yourself out of the panel).
 */
async function patchHandler(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json();
    const { id, isAdmin } = body;

    if (!id || typeof isAdmin !== "boolean") {
      return NextResponse.json({ error: "id and isAdmin are required" }, { status: 400 });
    }
    if (id === adminId) {
      return NextResponse.json({ error: "You cannot change your own admin status" }, { status: 400 });
    }

    const user = await userService.setAdmin(id, isAdmin);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, user });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/users", requestId });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/users — { id }
 * Permanently delete a user account and all of its data. Self-deletion is
 * blocked from the panel.
 */
async function deleteHandler(req: NextRequest) {
  const adminId = await isAdminRequest(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const requestId = req.headers.get("x-request-id") ?? undefined;

  try {
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    if (id === adminId) {
      return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
    }

    const ok = await userService.deleteAccount(id);
    if (!ok) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    monitoring.reportError(error, { route: "/api/admin/users", requestId });
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// Mutating admin actions are rate-limited (rule "admin": 30 / min).
export const PATCH = withRateLimit("admin", patchHandler);
export const DELETE = withRateLimit("admin", deleteHandler);
