CREATE TYPE "public"."job_status" AS ENUM('pending', 'running', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."wallpaper_source" AS ENUM('user', 'ai', 'stock');--> statement-breakpoint
CREATE TYPE "public"."wallpaper_status" AS ENUM('pending', 'approved', 'rejected', 'archived', 'deleted');--> statement-breakpoint
CREATE TABLE "ai_generation_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider" varchar(100) NOT NULL,
	"model" varchar(100) NOT NULL,
	"status" varchar(20) NOT NULL,
	"prompt" text,
	"category" varchar(100),
	"wallpaper_id" integer,
	"duration_ms" integer,
	"error" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analytics_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_type" varchar(50) NOT NULL,
	"wallpaper_id" integer,
	"user_id" integer,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"icon" varchar(50),
	"wallpaper_count" integer DEFAULT 0 NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "categories_name_unique" UNIQUE("name"),
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "collection_wallpapers" (
	"id" serial PRIMARY KEY NOT NULL,
	"collection_id" integer NOT NULL,
	"wallpaper_id" integer NOT NULL,
	"added_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"slug" varchar(250) NOT NULL,
	"description" text,
	"cover_image" text,
	"user_id" integer,
	"is_public" boolean DEFAULT true NOT NULL,
	"wallpaper_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "collections_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "download_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"wallpaper_id" integer NOT NULL,
	"user_id" integer,
	"visitor_id" varchar(100),
	"ip_address" varchar(45) NOT NULL,
	"downloaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"job_type" varchar(100) NOT NULL,
	"status" "job_status" DEFAULT 'pending' NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 3 NOT NULL,
	"scheduled_at" timestamp DEFAULT now() NOT NULL,
	"started_at" timestamp,
	"completed_at" timestamp,
	"error" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "moderation_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"wallpaper_id" integer NOT NULL,
	"admin_id" integer NOT NULL,
	"action" varchar(20) NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" varchar(255) NOT NULL,
	"window_start" timestamp NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "search_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"query" varchar(500) NOT NULL,
	"results" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"username" varchar(100) NOT NULL,
	"password_hash" text NOT NULL,
	"display_name" varchar(150),
	"avatar" text,
	"bio" text,
	"is_admin" boolean DEFAULT false NOT NULL,
	"total_uploads" integer DEFAULT 0 NOT NULL,
	"total_downloads" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "wallpaper_likes" (
	"id" serial PRIMARY KEY NOT NULL,
	"wallpaper_id" integer NOT NULL,
	"visitor_id" varchar(100) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wallpapers" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(300) NOT NULL,
	"slug" varchar(350) NOT NULL,
	"description" text,
	"image_url" text NOT NULL,
	"thumbnail_url" text,
	"original_width" integer NOT NULL,
	"original_height" integer NOT NULL,
	"status" "wallpaper_status" DEFAULT 'pending' NOT NULL,
	"source" "wallpaper_source" DEFAULT 'stock' NOT NULL,
	"creator_id" integer,
	"creator_name" varchar(150),
	"tags" jsonb DEFAULT '[]'::jsonb,
	"colors" jsonb DEFAULT '[]'::jsonb,
	"category" varchar(100),
	"views" integer DEFAULT 0 NOT NULL,
	"downloads" integer DEFAULT 0 NOT NULL,
	"last_download" timestamp,
	"likes" integer DEFAULT 0 NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_ai_generated" boolean DEFAULT false NOT NULL,
	"ai_model" varchar(100),
	"ai_prompt" text,
	"nsfw_score" integer DEFAULT 0,
	"quality_score" integer DEFAULT 80,
	"preview_url" text,
	"mobile_url" text,
	"desktop_url" text,
	"dominant_colors" jsonb DEFAULT '[]'::jsonb,
	"orientation" varchar(20),
	"aspect_ratio" integer,
	"exact_hash" varchar(64),
	"perceptual_hash" varchar(64),
	"duplicate_of" integer,
	"duplicate_confidence" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "wallpapers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "ai_generation_logs" ADD CONSTRAINT "ai_generation_logs_wallpaper_id_wallpapers_id_fk" FOREIGN KEY ("wallpaper_id") REFERENCES "public"."wallpapers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_wallpapers" ADD CONSTRAINT "collection_wallpapers_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_wallpapers" ADD CONSTRAINT "collection_wallpapers_wallpaper_id_wallpapers_id_fk" FOREIGN KEY ("wallpaper_id") REFERENCES "public"."wallpapers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "download_logs" ADD CONSTRAINT "download_logs_wallpaper_id_wallpapers_id_fk" FOREIGN KEY ("wallpaper_id") REFERENCES "public"."wallpapers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "download_logs" ADD CONSTRAINT "download_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_logs" ADD CONSTRAINT "moderation_logs_wallpaper_id_wallpapers_id_fk" FOREIGN KEY ("wallpaper_id") REFERENCES "public"."wallpapers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderation_logs" ADD CONSTRAINT "moderation_logs_admin_id_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallpaper_likes" ADD CONSTRAINT "wallpaper_likes_wallpaper_id_wallpapers_id_fk" FOREIGN KEY ("wallpaper_id") REFERENCES "public"."wallpapers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallpapers" ADD CONSTRAINT "wallpapers_creator_id_users_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallpapers" ADD CONSTRAINT "wallpapers_duplicate_of_wallpapers_id_fk" FOREIGN KEY ("duplicate_of") REFERENCES "public"."wallpapers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_gen_logs_provider_created_idx" ON "ai_generation_logs" USING btree ("provider","created_at");--> statement-breakpoint
CREATE INDEX "ai_gen_logs_status_created_idx" ON "ai_generation_logs" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "analytics_events_type_created_idx" ON "analytics_events" USING btree ("event_type","created_at");--> statement-breakpoint
CREATE INDEX "analytics_events_wallpaper_id_idx" ON "analytics_events" USING btree ("wallpaper_id");--> statement-breakpoint
CREATE INDEX "collection_wallpapers_collection_id_idx" ON "collection_wallpapers" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX "collection_wallpapers_wallpaper_id_idx" ON "collection_wallpapers" USING btree ("wallpaper_id");--> statement-breakpoint
CREATE INDEX "collections_user_id_idx" ON "collections" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "download_logs_ip_downloaded_at_idx" ON "download_logs" USING btree ("ip_address","downloaded_at");--> statement-breakpoint
CREATE INDEX "download_logs_wallpaper_id_idx" ON "download_logs" USING btree ("wallpaper_id");--> statement-breakpoint
CREATE INDEX "job_queue_status_scheduled_at_idx" ON "job_queue" USING btree ("status","scheduled_at");--> statement-breakpoint
CREATE INDEX "job_queue_job_type_status_created_idx" ON "job_queue" USING btree ("job_type","status","created_at");--> statement-breakpoint
CREATE INDEX "moderation_logs_wallpaper_id_idx" ON "moderation_logs" USING btree ("wallpaper_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rate_limit_events_key_window_uidx" ON "rate_limit_events" USING btree ("key","window_start");--> statement-breakpoint
CREATE INDEX "search_logs_created_at_idx" ON "search_logs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "wallpaper_likes_wallpaper_visitor_uidx" ON "wallpaper_likes" USING btree ("wallpaper_id","visitor_id");--> statement-breakpoint
CREATE INDEX "wallpaper_likes_visitor_id_idx" ON "wallpaper_likes" USING btree ("visitor_id");--> statement-breakpoint
CREATE INDEX "wallpapers_status_idx" ON "wallpapers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "wallpapers_status_created_at_idx" ON "wallpapers" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "wallpapers_status_downloads_idx" ON "wallpapers" USING btree ("status","downloads");--> statement-breakpoint
CREATE INDEX "wallpapers_status_views_idx" ON "wallpapers" USING btree ("status","views");--> statement-breakpoint
CREATE INDEX "wallpapers_status_likes_idx" ON "wallpapers" USING btree ("status","likes");--> statement-breakpoint
CREATE INDEX "wallpapers_category_idx" ON "wallpapers" USING btree ("category");--> statement-breakpoint
CREATE INDEX "wallpapers_creator_id_idx" ON "wallpapers" USING btree ("creator_id");--> statement-breakpoint
CREATE INDEX "wallpapers_exact_hash_idx" ON "wallpapers" USING btree ("exact_hash");--> statement-breakpoint
CREATE INDEX "wallpapers_perceptual_hash_idx" ON "wallpapers" USING btree ("perceptual_hash");