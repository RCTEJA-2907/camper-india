CREATE TABLE "builder_claims" (
	"id" serial PRIMARY KEY NOT NULL,
	"builder_id" integer NOT NULL,
	"user_id" integer,
	"kind" text NOT NULL,
	"method" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"role" text DEFAULT '' NOT NULL,
	"contact" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"decided_at" timestamp with time zone,
	"decided_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "builders" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "builders" ADD COLUMN "kind" text DEFAULT 'builder' NOT NULL;--> statement-breakpoint
ALTER TABLE "builders" ADD COLUMN "prefilled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "builders" ADD COLUMN "claimed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "builders" ADD COLUMN "contact_email" text;--> statement-breakpoint
ALTER TABLE "builder_claims" ADD CONSTRAINT "builder_claims_builder_id_builders_id_fk" FOREIGN KEY ("builder_id") REFERENCES "public"."builders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "builder_claims" ADD CONSTRAINT "builder_claims_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "builder_claims_status_idx" ON "builder_claims" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "builder_claims_builder_idx" ON "builder_claims" USING btree ("builder_id");--> statement-breakpoint
UPDATE "builders" SET "claimed_at" = "created_at" WHERE "owner_id" IS NOT NULL;
