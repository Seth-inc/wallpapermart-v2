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

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: varchar("display_name", { length: 150 }),
  avatar: text("avatar"),
  bio: text("bio"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  totalUploads: integer("total_uploads").default(0).notNull(),
  totalDownloads: integer("total_downloads").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const wallpapers = pgTable("wallpapers", {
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
});

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 250 }).notNull().unique(),
  description: text("description"),
  coverImage: text("cover_image"),
  userId: integer("user_id").references(() => users.id),
  isPublic: boolean("is_public").default(true).notNull(),
  wallpaperCount: integer("wallpaper_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const collectionWallpapers = pgTable("collection_wallpapers", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id")
    .references(() => collections.id)
    .notNull(),
  wallpaperId: integer("wallpaper_id")
    .references(() => wallpapers.id)
    .notNull(),
  addedAt: timestamp("added_at").defaultNow().notNull(),
});

export const wallpaperLikes = pgTable("wallpaper_likes", {
  id: serial("id").primaryKey(),
  wallpaperId: integer("wallpaper_id")
    .references(() => wallpapers.id)
    .notNull(),
  visitorId: varchar("visitor_id", { length: 100 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const searchLogs = pgTable("search_logs", {
  id: serial("id").primaryKey(),
  query: varchar("query", { length: 500 }).notNull(),
  results: integer("results").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  icon: varchar("icon", { length: 50 }),
  wallpaperCount: integer("wallpaper_count").default(0).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const moderationLogs = pgTable("moderation_logs", {
  id: serial("id").primaryKey(),
  wallpaperId: integer("wallpaper_id").references(() => wallpapers.id).notNull(),
  adminId: integer("admin_id").references(() => users.id).notNull(),
  action: varchar("action", { length: 20 }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const downloadLogs = pgTable("download_logs", {
  id: serial("id").primaryKey(),
  wallpaperId: integer("wallpaper_id").references(() => wallpapers.id).notNull(),
  userId: integer("user_id").references(() => users.id),
  visitorId: varchar("visitor_id", { length: 100 }),
  ipAddress: varchar("ip_address", { length: 45 }).notNull(),
  downloadedAt: timestamp("downloaded_at").defaultNow().notNull(),
});

export const analyticsEvents = pgTable("analytics_events", {
  id: serial("id").primaryKey(),
  eventType: varchar("event_type", { length: 50 }).notNull(),
  wallpaperId: integer("wallpaper_id"),
  userId: integer("user_id"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const jobStatusEnum = pgEnum("job_status", [
  "pending",
  "running",
  "completed",
  "failed",
]);

export const jobQueue = pgTable("job_queue", {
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
});
