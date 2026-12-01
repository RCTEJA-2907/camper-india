CREATE TYPE "public"."circuit_difficulty" AS ENUM('easy', 'moderate', 'challenging');--> statement-breakpoint
CREATE TABLE "circuit_follows" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"circuit_id" integer NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "circuit_follows_uq" UNIQUE("user_id","circuit_id")
);
--> statement-breakpoint
CREATE TABLE "circuit_stops" (
	"id" serial PRIMARY KEY NOT NULL,
	"circuit_id" integer NOT NULL,
	"place_id" integer NOT NULL,
	"sort" integer NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	CONSTRAINT "circuit_stops_place_uq" UNIQUE("circuit_id","place_id")
);
--> statement-breakpoint
CREATE TABLE "circuits" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"region" text NOT NULL,
	"states" text[] DEFAULT '{}'::text[] NOT NULL,
	"start_city" text NOT NULL,
	"end_city" text NOT NULL,
	"days" integer NOT NULL,
	"distance_km" integer NOT NULL,
	"best_season" text DEFAULT '' NOT NULL,
	"difficulty" "circuit_difficulty" DEFAULT 'moderate' NOT NULL,
	"cover_url" text,
	"tone" text DEFAULT 'from-orange-500 to-rose-500' NOT NULL,
	"badge_name" text NOT NULL,
	"tips" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "circuits_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "place_checkins" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"place_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "place_checkins_uq" UNIQUE("user_id","place_id")
);
--> statement-breakpoint
CREATE TABLE "places" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"state" text DEFAULT '' NOT NULL,
	"kind" text DEFAULT 'town' NOT NULL,
	"blurb" text DEFAULT '' NOT NULL,
	"camp_tip" text DEFAULT '' NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "places_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "stories" (
	"id" serial PRIMARY KEY NOT NULL,
	"author_id" integer NOT NULL,
	"title" text NOT NULL,
	"excerpt" text DEFAULT '' NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"cover_url" text,
	"video_ids" text[] DEFAULT '{}'::text[] NOT NULL,
	"circuit_id" integer,
	"van_id" integer,
	"trip_days" integer,
	"trip_month" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_cheers" (
	"id" serial PRIMARY KEY NOT NULL,
	"story_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_cheers_uq" UNIQUE("story_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "circuit_follows" ADD CONSTRAINT "circuit_follows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "circuit_follows" ADD CONSTRAINT "circuit_follows_circuit_id_circuits_id_fk" FOREIGN KEY ("circuit_id") REFERENCES "public"."circuits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "circuit_stops" ADD CONSTRAINT "circuit_stops_circuit_id_circuits_id_fk" FOREIGN KEY ("circuit_id") REFERENCES "public"."circuits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "circuit_stops" ADD CONSTRAINT "circuit_stops_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "place_checkins" ADD CONSTRAINT "place_checkins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "place_checkins" ADD CONSTRAINT "place_checkins_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_circuit_id_circuits_id_fk" FOREIGN KEY ("circuit_id") REFERENCES "public"."circuits"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_van_id_vans_id_fk" FOREIGN KEY ("van_id") REFERENCES "public"."vans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_cheers" ADD CONSTRAINT "story_cheers_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_cheers" ADD CONSTRAINT "story_cheers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "circuit_stops_circuit_idx" ON "circuit_stops" USING btree ("circuit_id","sort");--> statement-breakpoint
CREATE INDEX "places_kind_idx" ON "places" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "stories_circuit_idx" ON "stories" USING btree ("circuit_id");--> statement-breakpoint
CREATE INDEX "stories_van_idx" ON "stories" USING btree ("van_id");--> statement-breakpoint
CREATE INDEX "stories_author_idx" ON "stories" USING btree ("author_id");