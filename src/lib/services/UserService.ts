import { db } from "@/db";
import {
  users,
  wallpapers,
  wallpaperLikes,
  collections,
  collectionWallpapers,
  notifications,
  downloadLogs,
  moderationLogs,
  aiGenerationLogs,
} from "@/db/schema";
import { eq, and, ne, inArray, or, asc, desc, sql } from "drizzle-orm";
import { storage } from "@/lib/storage";
import { monitoring } from "@/lib/monitoring";
import bcrypt from "bcryptjs";
import { randomBytes, timingSafeEqual } from "node:crypto";

export interface PublicUser {
  id: number;
  email: string;
  username: string;
  displayName: string | null;
  avatar: string | null;
  coverImage: string | null;
  bio: string | null;
  isAdmin: boolean;
  emailVerified: boolean;
  totalUploads: number;
  totalDownloads: number;
  createdAt: string;
}

/** Identity fields returned by Google OAuth userinfo. */
export interface GoogleProfile {
  googleId: string;
  email: string;
  name?: string | null;
}

export interface UpdateProfileInput {
  displayName?: string | null;
  bio?: string | null;
  avatar?: string | null;
  coverImage?: string | null;
}

const publicSelect = {
  id: users.id,
  email: users.email,
  username: users.username,
  displayName: users.displayName,
  avatar: users.avatar,
  coverImage: users.coverImage,
  bio: users.bio,
  isAdmin: users.isAdmin,
  emailVerified: users.emailVerified,
  totalUploads: users.totalUploads,
  totalDownloads: users.totalDownloads,
  createdAt: users.createdAt,
};

/** The projected shape of `publicSelect` (excludes passwordHash/updatedAt). */
type PublicRow = {
  id: number;
  email: string;
  username: string;
  displayName: string | null;
  avatar: string | null;
  coverImage: string | null;
  bio: string | null;
  isAdmin: boolean;
  emailVerified: boolean;
  totalUploads: number;
  totalDownloads: number;
  createdAt: Date;
};

/** Serialize the projected row into the public shape. */
function toPublic(row: PublicRow): PublicUser {
  return {
    ...row,
    createdAt: row.createdAt?.toISOString?.() ?? String(row.createdAt),
  };
}

/**
 * UserService — user profile read, update, and account operations.
 */
export class UserService {
  /**
   * Get a user by their ID (includes email — only for the owner / admin).
   */
  async getUserById(id: number): Promise<PublicUser | null> {
    const [user] = await db
      .select(publicSelect)
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return user ? toPublic(user) : null;
  }

  /**
   * Get a user by their username (includes email — only for the owner).
   */
  async getUserByUsername(username: string): Promise<PublicUser | null> {
    const [user] = await db
      .select(publicSelect)
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    return user ? toPublic(user) : null;
  }

  /**
   * Update a user's profile fields. Only provided fields are changed.
   */
  async updateProfile(
    userId: number,
    input: UpdateProfileInput,
  ): Promise<PublicUser | null> {
    const updates: Partial<Record<string, unknown>> = {};

    if (input.displayName !== undefined) updates.displayName = input.displayName;
    if (input.bio !== undefined) updates.bio = input.bio;
    if (input.avatar !== undefined) updates.avatar = input.avatar;
    if (input.coverImage !== undefined) updates.coverImage = input.coverImage;

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning(publicSelect);

    return updated ? toPublic(updated) : null;
  }

  /**
   * Set or clear the avatar/cover image URL for a user. Returns the updated
   * user, or null when the user does not exist.
   */
  async setImage(
    userId: number,
    kind: "avatar" | "coverImage",
    url: string | null,
  ): Promise<PublicUser | null> {
    return this.updateProfile(userId, { [kind]: url });
  }

  /**
   * Number of likes received across a user's approved wallpapers.
   */
  async getLikesReceived(userId: number): Promise<number> {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(wallpaperLikes)
      .innerJoin(wallpapers, eq(wallpaperLikes.wallpaperId, wallpapers.id))
      .where(
        and(
          eq(wallpapers.creatorId, userId),
          eq(wallpapers.status, "approved"),
        ),
      );
    return row?.count ?? 0;
  }

  /**
   * Public (non-owner) profile data: no email, real aggregated stats.
   */
  async getPublicProfile(
    username: string,
  ): Promise<(Omit<PublicUser, "email"> & { totalLikesReceived: number; totalCollections: number }) | null> {
    const [user] = await db
      .select({
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        coverImage: users.coverImage,
        bio: users.bio,
        isAdmin: users.isAdmin,
        emailVerified: users.emailVerified,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (!user) return null;

    const [totalLikesReceived, totalCollections] = await Promise.all([
      this.getLikesReceived(user.id),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(collections)
        .where(and(eq(collections.userId, user.id), eq(collections.isPublic, true))),
    ]);

    return {
      ...user,
      totalLikesReceived,
      totalCollections: totalCollections[0]?.count ?? 0,
      createdAt: user.createdAt?.toISOString?.() ?? String(user.createdAt),
    };
  }

  /**
   * List users for the admin panel with search, pagination and sorting.
   * Admin-only — the full user row (including email) is returned.
   */
  async listUsers(filters: {
    page?: number;
    limit?: number;
    search?: string;
    adminOnly?: boolean;
    sort?: string;
  }): Promise<{
    items: Array<{
      id: number;
      email: string;
      username: string;
      displayName: string | null;
      avatar: string | null;
      isAdmin: boolean;
      totalUploads: number;
      totalDownloads: number;
      createdAt: string;
    }>;
    total: number;
    page: number;
    totalPages: number;
  }> {
    const { page: rawPage = 1, limit: rawLimit = 20, search, adminOnly, sort = "newest" } = filters;

    const page = Math.max(1, Math.floor(rawPage));
    const limit = Math.min(100, Math.max(1, Math.floor(rawLimit)));
    const offset = (page - 1) * limit;

    const conditions: ReturnType<typeof eq>[] = [];
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        sql`(${users.username} ILIKE ${pattern} OR ${users.displayName} ILIKE ${pattern} OR ${users.email} ILIKE ${pattern})` as unknown as ReturnType<typeof eq>,
      );
    }
    if (adminOnly) {
      conditions.push(eq(users.isAdmin, true));
    }
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const orderByCol =
      sort === "oldest" ? asc(users.createdAt)
        : sort === "uploads" ? desc(users.totalUploads)
          : sort === "downloads" ? desc(users.totalDownloads)
            : desc(users.createdAt);

    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        isAdmin: users.isAdmin,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
        total: sql<number>`count(*) OVER()::int`,
      })
      .from(users)
      .where(where)
      .orderBy(orderByCol)
      .limit(limit)
      .offset(offset);

    const total = rows[0]?.total ?? 0;

    return {
      items: rows.map(({ total: _total, ...rest }) => ({
        ...rest,
        createdAt: rest.createdAt.toISOString?.() ?? String(rest.createdAt),
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Grant or revoke admin privileges. Returns the updated user, or null when
   * the user does not exist. Admin-only.
   */
  async setAdmin(userId: number, isAdmin: boolean): Promise<{
    id: number;
    email: string;
    username: string;
    displayName: string | null;
    avatar: string | null;
    isAdmin: boolean;
    totalUploads: number;
    totalDownloads: number;
    createdAt: string;
  } | null> {
    const [row] = await db
      .update(users)
      .set({ isAdmin, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        avatar: users.avatar,
        isAdmin: users.isAdmin,
        totalUploads: users.totalUploads,
        totalDownloads: users.totalDownloads,
        createdAt: users.createdAt,
      });

    return row ? { ...row, createdAt: row.createdAt.toISOString?.() ?? String(row.createdAt) } : null;
  }

  /**
   * Change the user's email. Returns null if the email is already taken.
   */
  async updateEmail(
    userId: number,
    newEmail: string,
  ): Promise<PublicUser | null> {
    const normalized = newEmail.toLowerCase().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new Error("Invalid email address");
    }

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, normalized), ne(users.id, userId)))
      .limit(1);
    if (existing) return null; // taken by another account

    const [row] = await db
      .update(users)
      .set({ email: normalized })
      .where(eq(users.id, userId))
      .returning(publicSelect);

    return row ? toPublic(row) : null;
  }

  /**
   * Set a new password hash. The caller verifies the current password.
   */
  async setPasswordHash(userId: number, hash: string): Promise<boolean> {
    const [row] = await db
      .update(users)
      .set({ passwordHash: hash })
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return row !== undefined;
  }

  /**
   * True when the user has a password (as opposed to a Google-only account).
   */
  async hasPassword(userId: number): Promise<boolean> {
    const [user] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return Boolean(user?.passwordHash);
  }

  /**
   * Find or create a user for a Google OAuth identity.
   *
   * 1. Existing user linked to this Google account → return it.
   * 2. Password account with the same email → link the Google ID and mark the
   *    email verified (Google already confirmed the address).
   * 3. Otherwise → create a new account with no password, derived username,
   *    and the email pre-verified.
   */
  async findOrCreateGoogleUser(profile: GoogleProfile): Promise<PublicUser> {
    const email = profile.email.toLowerCase().trim();

    const [byGoogleId] = await db
      .select(publicSelect)
      .from(users)
      .where(eq(users.googleId, profile.googleId))
      .limit(1);
    if (byGoogleId) return toPublic(byGoogleId);

    const [byEmail] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (byEmail) {
      const [linked] = await db
        .update(users)
        .set({ googleId: profile.googleId, emailVerified: true, updatedAt: new Date() })
        .where(eq(users.id, byEmail.id))
        .returning(publicSelect);
      if (linked) return toPublic(linked);
    }

    const base =
      (profile.name || email.split("@")[0] || "user")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 20) || "user";
    const username = await this.uniqueUsername(base);

    const [created] = await db
      .insert(users)
      .values({
        email,
        username,
        googleId: profile.googleId,
        passwordHash: null,
        emailVerified: true,
        displayName: profile.name || username,
        isAdmin: false,
      })
      .returning(publicSelect);

    return toPublic(created);
  }

  /**
   * Generate a new email-verification token (24h expiry) and persist it.
   * Returns the raw token — the caller decides how to deliver it.
   */
  async generateVerificationToken(userId: number): Promise<string> {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await db
      .update(users)
      .set({ verificationToken: token, verificationTokenExpiresAt: expiresAt })
      .where(eq(users.id, userId));
    return token;
  }

  /**
   * Redeem a verification token: constant-time match against the stored token,
   * reject if expired, then mark the email verified and clear the token.
   * Returns false for any invalid/expired/missing token.
   */
  async verifyEmailToken(token: string): Promise<boolean> {
    if (!token) return false;

    const [user] = await db
      .select({
        id: users.id,
        verificationToken: users.verificationToken,
        verificationTokenExpiresAt: users.verificationTokenExpiresAt,
      })
      .from(users)
      .where(eq(users.verificationToken, token))
      .limit(1);
    if (!user?.verificationToken) return false;

    // Both sides are the same hex field, so lengths match unless tampered.
    const a = Buffer.from(user.verificationToken, "utf8");
    const b = Buffer.from(token, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

    if (
      user.verificationTokenExpiresAt &&
      user.verificationTokenExpiresAt.getTime() < Date.now()
    ) {
      return false;
    }

    await db
      .update(users)
      .set({
        emailVerified: true,
        verificationToken: null,
        verificationTokenExpiresAt: null,
      })
      .where(eq(users.id, user.id));

    return true;
  }

  /**
   * Generate a one-time password-reset token (1h expiry) for the account that
   * owns `email`. Returns null when no such account exists or the account has
   * no password (Google-only) — callers must treat null the same as success to
   * avoid leaking which addresses are registered.
   */
  async generatePasswordResetToken(email: string): Promise<string | null> {
    const normalized = email.toLowerCase().trim();
    const [user] = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, normalized))
      .limit(1);
    if (!user?.passwordHash) return null; // no account, or Google-only account

    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await db
      .update(users)
      .set({ passwordResetToken: token, passwordResetTokenExpiresAt: expiresAt })
      .where(eq(users.id, user.id));
    return token;
  }

  /**
   * Redeem a password-reset token: constant-time match, reject if expired,
   * then set the new password hash and clear the token. Returns false for any
   * invalid/expired/missing token.
   */
  async resetPasswordWithToken(token: string, newPassword: string): Promise<boolean> {
    if (!token) return false;

    const [user] = await db
      .select({
        id: users.id,
        passwordResetToken: users.passwordResetToken,
        passwordResetTokenExpiresAt: users.passwordResetTokenExpiresAt,
      })
      .from(users)
      .where(eq(users.passwordResetToken, token))
      .limit(1);
    if (!user?.passwordResetToken) return false;

    const a = Buffer.from(user.passwordResetToken, "utf8");
    const b = Buffer.from(token, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

    if (
      user.passwordResetTokenExpiresAt &&
      user.passwordResetTokenExpiresAt.getTime() < Date.now()
    ) {
      return false;
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await db
      .update(users)
      .set({
        passwordHash: hash,
        passwordResetToken: null,
        passwordResetTokenExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    return true;
  }

  /**
   * Derive an unused username from a base slug by appending random hex when
   * the base is taken.
   */
  private async uniqueUsername(base: string): Promise<string> {
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, base))
      .limit(1);
    if (!taken) return base;

    for (let i = 0; i < 5; i++) {
      const candidate = `${base}${randomBytes(4).toString("hex")}`.slice(0, 100);
      const [occupied] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.username, candidate))
        .limit(1);
      if (!occupied) return candidate;
    }

    throw new Error("Could not generate a unique username");
  }

  /**
   * Verify the user's password, then permanently delete their account.
   * Returns false when the password is wrong, the user no longer exists, or
   * the account has no password (Google-only).
   */
  async verifyAndDeleteAccount(userId: number, password: string): Promise<boolean> {
    const [user] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) return false;
    if (!user.passwordHash) return false; // Google-only account — no password

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return false;

    return this.deleteAccount(userId);
  }

  /**
   * Permanently delete an account and all of its data (wallpapers, likes,
   * collections, notifications, download history, moderation/AI logs, and
   * the user's uploaded media files). Runs in a transaction so nothing is
   * half-removed on failure.
   */
  async deleteAccount(userId: number): Promise<boolean> {
    // Best-effort media cleanup — the files a user uploaded. Fetched before
    // the rows are deleted so the URLs are still available.
    const media: string[] = [];
    try {
      const rows = await db
        .select({
          imageUrl: wallpapers.imageUrl,
          thumbnailUrl: wallpapers.thumbnailUrl,
          previewUrl: wallpapers.previewUrl,
          mobileUrl: wallpapers.mobileUrl,
          desktopUrl: wallpapers.desktopUrl,
        })
        .from(wallpapers)
        .where(eq(wallpapers.creatorId, userId));
      for (const r of rows) {
        for (const url of [
          r.imageUrl,
          r.thumbnailUrl,
          r.previewUrl,
          r.mobileUrl,
          r.desktopUrl,
        ]) {
          if (url) media.push(url);
        }
      }
      const [me] = await db
        .select({ avatar: users.avatar, coverImage: users.coverImage })
        .from(users)
        .where(eq(users.id, userId));
      if (me?.avatar) media.push(me.avatar);
      if (me?.coverImage) media.push(me.coverImage);
    } catch (error) {
      monitoring.reportError(error, { route: "UserService.deleteAccount.media" });
    }

    await db.transaction(async (tx) => {
      const ownWallpapers = tx
        .select({ id: wallpapers.id })
        .from(wallpapers)
        .where(eq(wallpapers.creatorId, userId));
      const ownCollections = tx
        .select({ id: collections.id })
        .from(collections)
        .where(eq(collections.userId, userId));

      // 1. Likes on the user's wallpapers + the user's own likes.
      await tx
        .delete(wallpaperLikes)
        .where(
          or(
            inArray(wallpaperLikes.wallpaperId, ownWallpapers),
            eq(wallpaperLikes.visitorId, `user_${userId}`),
          ),
        );

      // 2. Collection links touching the user's wallpapers or collections.
      await tx
        .delete(collectionWallpapers)
        .where(
          or(
            inArray(collectionWallpapers.wallpaperId, ownWallpapers),
            inArray(collectionWallpapers.collectionId, ownCollections),
          ),
        );

      // 3. Collections.
      await tx.delete(collections).where(eq(collections.userId, userId));

      // 4. Download history (their downloads + downloads of their files).
      await tx
        .delete(downloadLogs)
        .where(
          or(
            inArray(downloadLogs.wallpaperId, ownWallpapers),
            eq(downloadLogs.userId, userId),
          ),
        );

      // 5. Moderation + AI logs referencing their wallpapers.
      await tx
        .delete(moderationLogs)
        .where(
          or(
            inArray(moderationLogs.wallpaperId, ownWallpapers),
            eq(moderationLogs.adminId, userId),
          ),
        );
      await tx
        .delete(aiGenerationLogs)
        .where(inArray(aiGenerationLogs.wallpaperId, ownWallpapers));

      // 6. Detach any duplicate-of links pointing at their wallpapers.
      await tx
        .update(wallpapers)
        .set({ duplicateOf: null })
        .where(inArray(wallpapers.duplicateOf, ownWallpapers));

      // 7. Wallpapers.
      await tx.delete(wallpapers).where(eq(wallpapers.creatorId, userId));

      // 8. Notifications.
      await tx.delete(notifications).where(eq(notifications.userId, userId));

      // 9. The user row itself.
      const deleted = await tx
        .delete(users)
        .where(eq(users.id, userId))
        .returning({ id: users.id });
      if (deleted.length === 0) return;
    });

    // Media cleanup after the DB commit — best effort, never fatal.
    const unique = [...new Set(media)];
    if (unique.length > 0) {
      Promise.all(unique.map((url) => storage.delete(url).catch(() => {}))).catch(() => {});
    }

    return true;
  }
}

/** Singleton export */
export const userService = new UserService();
