ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "google_id" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "verification_token" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "verification_token_expires_at" timestamp;--> statement-breakpoint
CREATE UNIQUE INDEX "users_google_id_uidx" ON "users" USING btree ("google_id");--> statement-breakpoint
-- Grandfather pre-existing password accounts: they registered before email
-- verification existed, so treat them as verified. Only new registrations
-- start unverified.
UPDATE "users" SET "email_verified" = true WHERE "password_hash" IS NOT NULL;