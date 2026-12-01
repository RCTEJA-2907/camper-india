ALTER TABLE "users" ALTER COLUMN "phone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "phone_verified_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "unverified_phone" text;