CREATE TYPE "public"."quote_status" AS ENUM('new', 'quoted', 'accepted', 'declined', 'closed');--> statement-breakpoint
ALTER TYPE "public"."role" ADD VALUE 'builder';--> statement-breakpoint
CREATE TABLE "builder_media" (
	"id" serial PRIMARY KEY NOT NULL,
	"builder_id" integer NOT NULL,
	"url" text NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "builders" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" integer NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"about" text DEFAULT '' NOT NULL,
	"city" text NOT NULL,
	"state" text DEFAULT '' NOT NULL,
	"services" text[] DEFAULT '{}'::text[] NOT NULL,
	"base_vehicles" text[] DEFAULT '{}'::text[] NOT NULL,
	"price_from" integer,
	"price_to" integer,
	"lead_weeks" integer,
	"builds_done" integer,
	"since" integer,
	"phone" text,
	"website" text,
	"instagram" text,
	"video_ids" text[] DEFAULT '{}'::text[] NOT NULL,
	"cover_url" text,
	"verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "builders_owner_id_unique" UNIQUE("owner_id"),
	CONSTRAINT "builders_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "quote_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"quote_id" integer NOT NULL,
	"sender_id" integer NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"amount" integer,
	"weeks" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quote_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"builder_id" integer NOT NULL,
	"requester_id" integer NOT NULL,
	"base_vehicle" text NOT NULL,
	"owns_vehicle" boolean DEFAULT false NOT NULL,
	"services" text[] DEFAULT '{}'::text[] NOT NULL,
	"sleeps" integer,
	"budget" integer,
	"timeline" text DEFAULT 'exploring' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"contact_phone" text,
	"status" "quote_status" DEFAULT 'new' NOT NULL,
	"quoted_amount" integer,
	"quoted_weeks" integer,
	"builder_seen_at" timestamp with time zone,
	"requester_seen_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "builder_media" ADD CONSTRAINT "builder_media_builder_id_builders_id_fk" FOREIGN KEY ("builder_id") REFERENCES "public"."builders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "builders" ADD CONSTRAINT "builders_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_messages" ADD CONSTRAINT "quote_messages_quote_id_quote_requests_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quote_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_messages" ADD CONSTRAINT "quote_messages_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_builder_id_builders_id_fk" FOREIGN KEY ("builder_id") REFERENCES "public"."builders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_requester_id_users_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "builder_media_builder_idx" ON "builder_media" USING btree ("builder_id","sort");--> statement-breakpoint
CREATE INDEX "builders_city_idx" ON "builders" USING btree ("city");--> statement-breakpoint
CREATE INDEX "quote_messages_quote_idx" ON "quote_messages" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "quote_requests_builder_idx" ON "quote_requests" USING btree ("builder_id","status");--> statement-breakpoint
CREATE INDEX "quote_requests_requester_idx" ON "quote_requests" USING btree ("requester_id");