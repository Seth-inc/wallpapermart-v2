import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface PublicUser {
  id: number;
  email: string;
  username: string;
  displayName: string | null;
  avatar: string | null;
  bio: string | null;
  isAdmin: boolean;
  totalUploads: number;
  totalDownloads: number;
  createdAt: string;
}

export interface UpdateProfileInput {
  displayName?: string | null;
  bio?: string | null;
  avatar?: string | null;
}

/**
 * UserService — user profile read and update operations.
 */
export class UserService {
  /**
   * Get a user by their ID.
   */
  async getUserById(id: number): Promise<PublicUser | null> {
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        bio: users.bio,
        isAdmin: users.isAdmin,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) return null;

    return {
      ...user,
      createdAt: user.createdAt?.toISOString?.() ?? String(user.createdAt),
    };
  }

  /**
   * Get a user by their username.
   */
  async getUserByUsername(username: string): Promise<PublicUser | null> {
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        bio: users.bio,
        isAdmin: users.isAdmin,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (!user) return null;

    return {
      ...user,
      createdAt: user.createdAt?.toISOString?.() ?? String(user.createdAt),
    };
  }

  /**
   * Update a user's profile fields.
   *
   * Only the fields provided will be updated.
   */
  async updateProfile(
    userId: number,
    input: UpdateProfileInput,
  ): Promise<PublicUser> {
    const updates: Partial<Record<string, unknown>> = {};

    if (input.displayName !== undefined) {
      updates.displayName = input.displayName;
    }
    if (input.bio !== undefined) {
      updates.bio = input.bio;
    }
    if (input.avatar !== undefined) {
      updates.avatar = input.avatar;
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        bio: users.bio,
        isAdmin: users.isAdmin,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
      });

    return {
      ...updated,
      createdAt: updated.createdAt?.toISOString?.() ?? String(updated.createdAt),
    };
  }
}

/** Singleton export */
export const userService = new UserService();
