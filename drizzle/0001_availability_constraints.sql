-- Postgres guarantees no double bookings, even if two hosts' clicks race.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
-- A van can't have two confirmed (accepted or completed) bookings on overlapping days.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist ("van_id" WITH =, daterange("start_date", "end_date", '[)') WITH &&)
  WHERE ("status" IN ('accepted', 'completed'));
