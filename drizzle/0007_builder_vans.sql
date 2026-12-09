ALTER TABLE "quote_requests" ADD COLUMN "van_id" integer;--> statement-breakpoint
ALTER TABLE "vans" ADD COLUMN "builder_id" integer;--> statement-breakpoint
ALTER TABLE "vans" ADD COLUMN "for_rent" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_van_id_vans_id_fk" FOREIGN KEY ("van_id") REFERENCES "public"."vans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vans" ADD CONSTRAINT "vans_builder_id_builders_id_fk" FOREIGN KEY ("builder_id") REFERENCES "public"."builders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "vans_builder_idx" ON "vans" USING btree ("builder_id");