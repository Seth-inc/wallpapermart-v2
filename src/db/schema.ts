import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  timestamp,
  varchar,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
  AnyPgColumn,
} from "drizzle-orm/pg-core";

export const wallpaperStatusEnum = pgEnum("wallpaper_status", [
  "pending",
  "approved",
  "rejected",
  "archived",
  "deleted",
]);

export const wallpaperSourceEnum = pgEnum("wallpaper_source", [
  "user",
  "ai",
  "stock",
]);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    username: varchar("username", { length: 100 }).notNull().unique(),
    // Nullable because Google-only accounts have no password.
    passwordHash: text("password_hash"),
    googleId: varchar("google_id", { length: 255 }),
    emailVerified: boolean("email_verified").default(false).notNull(),
    verificationToken: varchar("verification_token", { length: 255 }),
    verificationTokenExpiresAt: timestamp("verification_token_expires_at"),
    passwordResetToken: varchar("password_reset_token", { length: 255 }),
    passwordResetTokenExpiresAt: timestamp("password_reset_token_expires_at"),
    displayName: varchar("display_name", { length: 150 }),
    avatar: text("avatar"),
    coverImage: text("cover_image"),
    bio: text("bio"),
    isAdmin: boolean("is_admin").default(false).notNull(),
    totalUploads: integer("total_uploads").default(0).notNull(),
    totalDownloads: integer("total_downloads").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_google_id_uidx").on(t.googleId)],
);

export const wallpapers = pgTable(
  "wallpapers",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 300 }).notNull(),
    slug: varchar("slug", { length: 350 }).notNull().unique(),
    description: text("description"),
    imageUrl: text("image_url").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    originalWidth: integer("original_width").notNull(),
    originalHeight: integer("original_height").notNull(),
    status: wallpaperStatusEnum("status").default("pending").notNull(),
    source: wallpaperSourceEnum("source").default("stock").notNull(),
    creatorId: integer("creator_id").references(() => users.id),
    creatorName: varchar("creator_name", { length: 150 }),
    tags: jsonb("tags").$type<string[]>().default([]),
    colors: jsonb("colors").$type<string[]>().default([]),
    category: varchar("category", { length: 100 }),
    views: integer("views").default(0).notNull(),
    downloads: integer("downloads").default(0).notNull(),
    lastDownload: timestamp("last_download"),
    likes: integer("likes").default(0).notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    isAiGenerated: boolean("is_ai_generated").default(false).notNull(),
    aiModel: varchar("ai_model", { length: 100 }),
    aiPrompt: text("ai_prompt"),
    nsfwScore: integer("nsfw_score").default(0),
    qualityScore: integer("quality_score").default(80),
    // Image variants (Module I — Thumbnail Pipeline)
    previewUrl: text("preview_url"),
    mobileUrl: text("mobile_url"),
    desktopUrl: text("desktop_url"),
    // Rich metadata (Module C — Metadata Engine)
    dominantColors: jsonb("dominant_colors").$type<string[]>().default([]),
    orientation: varchar("orientation", { length: 20 }),
    aspectRatio: integer("aspect_ratio"),
    // Duplicate detection (Module D)
    exactHash: varchar("exact_hash", { length: 64 }),
    perceptualHash: varchar("perceptual_hash", { length: 64 }),
    duplicateOf: integer("duplicate_of").references((): AnyPgColumn => wallpapers.id),
    duplicateConfidence: integer("duplicate_confidence"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    // Public list always filters `status` then sorts; moderation orders by createdAt.
    index("wallpapers_status_idx").on(t.status),
    index("wallpapers_status_created_at_idx").on(t.status, t.createdAt),
    index("wallpapers_status_downloads_idx").on(t.status, t.downloads),
    index("wallpapers_status_views_idx").on(t.status, t.views),
    index("wallpapers_status_likes_idx").on(t.status, t.likes),
    // Category filter + profile/creator filters.
    index("wallpapers_category_idx").on(t.category),
    index("wallpapers_creator_id_idx").on(t.creatorId),
    // Duplicate detection (exact match + bounded perceptual scan).
    index("wallpapers_exact_hash_idx").on(t.exactHash),
    index("wallpapers_perceptual_hash_idx").on(t.perceptualHash),
  ],
);

export const collections = pgTable(
  "collections",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 250 }).notNull().unique(),
    description: text("description"),
    coverImage: text("cover_image"),
    userId: integer("user_id").references(() => users.id),
    isPublic: boolean("is_public").default(true).notNull(),
    wallpaperCount: integer("wallpaper_count").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("collections_user_id_idx").on(t.userId)],
);

export const collectionWallpapers = pgTable(
  "collection_wallpapers",
  {
    id: serial("id").primaryKey(),
    collectionId: integer("collection_id")
      .references(() => collections.id)
      .notNull(),
    wallpaperId: integer("wallpaper_id")
      .references(() => wallpapers.id)
      .notNull(),
    // Manual ordering within a collection (Phase 4, Module C).
    position: integer("position").default(0).notNull(),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (t) => [
    index("collection_wallpapers_collection_id_idx").on(t.collectionId),
    index("collection_wallpapers_wallpaper_id_idx").on(t.wallpaperId),
  ],
);

export const wallpaperLikes = pgTable(
  "wallpaper_likes",
  {
    id: serial("id").primaryKey(),
    wallpaperId: integer("wallpaper_id")
      .references(() => wallpapers.id)
      .notNull(),
    visitorId: varchar("visitor_id", { length: 100 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    // Prevent double-likes and support "has this visitor liked it?" lookups.
    uniqueIndex("wallpaper_likes_wallpaper_visitor_uidx").on(t.wallpaperId, t.visitorId),
    index("wallpaper_likes_visitor_id_idx").on(t.visitorId),
  ],
);

export const searchLogs = pgTable(
  "search_logs",
  {
    id: serial("id").primaryKey(),
    query: varchar("query", { length: 500 }).notNull(),
    results: integer("results").default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("search_logs_created_at_idx").on(t.createdAt)],
);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  icon: varchar("icon", { length: 50 }),
  wallpaperCount: integer("wallpaper_count").default(0).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const moderationLogs = pgTable(
  "moderation_logs",
  {
    id: serial("id").primaryKey(),
    wallpaperId: integer("wallpaper_id").references(() => wallpapers.id).notNull(),
    adminId: integer("admin_id").references(() => users.id).notNull(),
    action: varchar("action", { length: 20 }).notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("moderation_logs_wallpaper_id_idx").on(t.wallpaperId)],
);

export const downloadLogs = pgTable(
  "download_logs",
  {
    id: serial("id").primaryKey(),
    wallpaperId: integer("wallpaper_id").references(() => wallpapers.id).notNull(),
    userId: integer("user_id").references(() => users.id),
    visitorId: varchar("visitor_id", { length: 100 }),
    ipAddress: varchar("ip_address", { length: 45 }).notNull(),
    downloadedAt: timestamp("downloaded_at").defaultNow().notNull(),
  },
  (t) => [
    // Rate-limit window scan (IP + time) and per-wallpaper stats.
    index("download_logs_ip_downloaded_at_idx").on(t.ipAddress, t.downloadedAt),
    index("download_logs_wallpaper_id_idx").on(t.wallpaperId),
  ],
);

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: serial("id").primaryKey(),
    eventType: varchar("event_type", { length: 50 }).notNull(),
    wallpaperId: integer("wallpaper_id"),
    userId: integer("user_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    // Every trend/count query filters event_type + created_at.
    index("analytics_events_type_created_idx").on(t.eventType, t.createdAt),
    index("analytics_events_wallpaper_id_idx").on(t.wallpaperId),
  ],
);

export const jobStatusEnum = pgEnum("job_status", [
  "pending",
  "running",
  "completed",
  "failed",
]);

export const jobQueue = pgTable(
  "job_queue",
  {
    id: serial("id").primaryKey(),
    jobType: varchar("job_type", { length: 100 }).notNull(),
    status: jobStatusEnum("status").default("pending").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().default({}).notNull(),
    attempts: integer("attempts").default(0).notNull(),
    maxAttempts: integer("max_attempts").default(3).notNull(),
    scheduledAt: timestamp("scheduled_at").defaultNow().notNull(),
    startedAt: timestamp("started_at"),
    completedAt: timestamp("completed_at"),
    error: text("error"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    // processNext SKIP-LOCKED candidate pick + scheduler today-stats.
    index("job_queue_status_scheduled_at_idx").on(t.status, t.scheduledAt),
    index("job_queue_job_type_status_created_idx").on(t.jobType, t.status, t.createdAt),
  ],
);

/**
 * AI generation usage log — per-attempt audit trail for quota tracking
 * and provider usage statistics (Phase 3, Module D).
 */
export const aiGenerationLogs = pgTable(
  "ai_generation_logs",
  {
    id: serial("id").primaryKey(),
    provider: varchar("provider", { length: 100 }).notNull(),
    model: varchar("model", { length: 100 }).notNull(),
    status: varchar("status", { length: 20 }).notNull(), // success | error | fallback
    prompt: text("prompt"),
    category: varchar("category", { length: 100 }),
    wallpaperId: integer("wallpaper_id").references(() => wallpapers.id),
    durationMs: integer("duration_ms"),
    error: text("error"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("ai_gen_logs_provider_created_idx").on(t.provider, t.createdAt),
    index("ai_gen_logs_status_created_idx").on(t.status, t.createdAt),
  ],
);

/**
 * Rate-limit window events — DB backstop for the hybrid rate limiter
 * (Phase 3, Module E). One row per (key, window_start) with an upserted count.
 */
export const rateLimitEvents = pgTable(
  "rate_limit_events",
  {
    id: serial("id").primaryKey(),
    key: varchar("key", { length: 255 }).notNull(), // rl:{rule}:{ip} | rl:{rule}:user:{id}
    windowStart: timestamp("window_start").notNull(),
    count: integer("count").default(1).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("rate_limit_events_key_window_uidx").on(t.key, t.windowStart)],
);

/**
 * In-app notifications (Phase 4, Module A). Replaces the former mock
 * notifications page with real, persisted notifications generated by
 * platform events (welcome, likes on uploads, being featured).
 */
export const notificationTypeEnum = pgEnum("notification_type", [
  "like",
  "download",
  "follow",
  "featured",
  "system",
]);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id).notNull(),
    type: notificationTypeEnum("type").default("system").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    message: text("message").notNull(),
    link: text("link"),
    read: boolean("read").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("notifications_user_created_idx").on(t.userId, t.createdAt),
    index("notifications_user_read_idx").on(t.userId, t.read),
  ],
);
