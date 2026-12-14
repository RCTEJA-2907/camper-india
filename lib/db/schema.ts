// PostgreSQL schema (Drizzle ORM). Change this file, then run `npm run db:generate`
// to create a migration in /drizzle and `npm run db:migrate` to apply it.
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn, boolean, check, date, index, integer, jsonb, pgEnum, pgTable, real, serial, text, timestamp, unique,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["renter", "host", "builder"]);
export const vanTypeEnum = pgEnum("van_type", ["campervan", "motorhome", "caravan", "4x4"]);
export const mediaKindEnum = pgEnum("media_kind", ["image", "video", "embed"]);
export const bookingStatusEnum = pgEnum("booking_status", ["requested", "accepted", "declined", "cancelled", "completed"]);
export const offerStatusEnum = pgEnum("offer_status", ["pending", "accepted", "declined"]);

const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow();

// Accounts have a verified phone number (E.164, e.g. +919876543210). People sign in with a
// WhatsApp code to that number or with Google; Google sign-ups add and verify a phone first.
// While phone verification is switched off (PHONE_VERIFICATION, see lib/auth/config.ts), Google
// sign-ups can skip it: `phone` stays empty and any number they type goes in `unverified_phone`.
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").unique(), // verified only
  phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true, mode: "string" }).defaultNow(),
  unverifiedPhone: text("unverified_phone"), // typed at sign-up while verification is off; never used to sign in
  email: text("email").unique(), // optional; set from Google
  googleSub: text("google_sub").unique(), // Google account id, once linked
  avatarUrl: text("avatar_url"),
  role: roleEnum("role").notNull(),
  city: text("city"),
  // Suspended by an admin: can't sign in, and existing sessions stop working.
  suspendedAt: timestamp("suspended_at", { withTimezone: true, mode: "string" }),
  suspendedReason: text("suspended_reason"),
  createdAt: createdAt(),
});

// Login sessions. The cookie holds a random token; only its SHA-256 hash is stored here.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256(token), hex
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
  // How this session was started: "google", "whatsapp", "demo", or "other" (older sessions). The admin
  // area only accepts Google sessions, so a phone login can never reach it.
  via: text("via").notNull().default("other"),
  googleEmail: text("google_email"), // the email Google verified at this sign-in (Google sessions only)
  createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

// One-time codes sent over WhatsApp. Only an HMAC of the code is stored.
export const otpCodes = pgTable("otp_codes", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull(),
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true, mode: "string" }),
  createdAt: createdAt(),
}, (t) => [index("otp_codes_phone_idx").on(t.phone, t.createdAt)]);

export const vans = pgTable("vans", {
  id: serial("id").primaryKey(),
  hostId: integer("host_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  city: text("city").notNull(),
  state: text("state").notNull().default(""),
  type: vanTypeEnum("type").notNull().default("campervan"),
  make: text("make").notNull().default(""),
  model: text("model").notNull().default(""),
  year: integer("year"),
  fuel: text("fuel").notNull().default("diesel"),
  transmission: text("transmission").notNull().default("manual"),
  seats: integer("seats").notNull().default(4),
  sleeps: integer("sleeps").notNull().default(2),
  lengthM: real("length_m"),
  mileageKmpl: real("mileage_kmpl"),
  facilities: text("facilities").array().notNull().default(sql`'{}'::text[]`), // keys from lib/facilities.ts
  rules: text("rules").notNull().default(""),
  pricePerDay: integer("price_per_day").notNull(), // INR
  kmPerDay: integer("km_per_day").notNull(), // free km included per day
  extraKmRate: integer("extra_km_rate").notNull(), // INR per km beyond the allowance
  deposit: integer("deposit").notNull().default(0),
  minDays: integer("min_days").notNull().default(1), // shortest trip the host accepts
  sourceVideoUrl: text("source_video_url"),
  aiDraft: jsonb("ai_draft"),
  // The workshop that built this van (see `builders`, defined below). A builder's own vans and vans hosts
  // credit to a builder both show on the builder's page.
  builderId: integer("builder_id").references((): AnyPgColumn => builders.id, { onDelete: "set null" }),
  // false = showcase only: on the builder's page and its own page, but not in rental search and not bookable.
  forRent: boolean("for_rent").notNull().default(true),
  // Taken down by the Camper India team (see admin_actions). Hidden from everyone but the owner and admins.
  hiddenAt: timestamp("hidden_at", { withTimezone: true, mode: "string" }),
  hiddenReason: text("hidden_reason"),
  createdAt: createdAt(),
}, (t) => [index("vans_city_idx").on(t.city), index("vans_host_idx").on(t.hostId), index("vans_builder_idx").on(t.builderId)]);

export const vanMedia = pgTable("van_media", {
  id: serial("id").primaryKey(),
  vanId: integer("van_id").notNull().references(() => vans.id, { onDelete: "cascade" }),
  kind: mediaKindEnum("kind").notNull(),
  url: text("url").notNull(),
  sort: integer("sort").notNull().default(0),
  section: text("section"), // a key from lib/sections.ts, e.g. "kitchen"; null = untagged
  caption: text("caption").notNull().default(""),
});

// Dates are [start_date, end_date): end_date is the drop-off day, when the van is free again.
export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  vanId: integer("van_id").notNull().references(() => vans.id),
  renterId: integer("renter_id").notNull().references(() => users.id),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  guests: integer("guests").notNull(),
  estKm: integer("est_km").notNull(),
  pricePerDay: integer("price_per_day").notNull(), // listed price, or the price agreed in chat
  kmPerDay: integer("km_per_day").notNull(),
  extraKmRate: integer("extra_km_rate").notNull(),
  quotedTotal: integer("quoted_total").notNull(),
  actualKm: integer("actual_km"), // filled by the host when the van comes back
  finalTotal: integer("final_total"),
  status: bookingStatusEnum("status").notNull().default("requested"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, (t) => [
  check("bookings_dates_chk", sql`${t.endDate} > ${t.startDate}`),
  index("bookings_van_dates_idx").on(t.vanId, t.startDate),
  index("bookings_renter_idx").on(t.renterId),
  // The no-double-booking exclusion constraint lives in drizzle/0001_availability_constraints.sql.
]);

// Audit trail shown on the booking page: requested → accepted → completed, etc.
export const bookingEvents = pgTable("booking_events", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  actorId: integer("actor_id").references(() => users.id),
  status: bookingStatusEnum("status").notNull(),
  note: text("note").notNull().default(""),
  createdAt: createdAt(),
});

// Dates a host has taken the van off the market (personal use, servicing...). Same [start, end) convention.
export const vanBlocks = pgTable("van_blocks", {
  id: serial("id").primaryKey(),
  vanId: integer("van_id").notNull().references(() => vans.id, { onDelete: "cascade" }),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  note: text("note").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [check("van_blocks_dates_chk", sql`${t.endDate} > ${t.startDate}`), index("van_blocks_van_idx").on(t.vanId)]);

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  vanId: integer("van_id").notNull().references(() => vans.id),
  userId: integer("user_id").notNull().references(() => users.id),
  bookingId: integer("booking_id").references(() => bookings.id).unique(),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  // Taken down by the Camper India team (see admin_actions). Hidden from everyone but the owner and admins.
  hiddenAt: timestamp("hidden_at", { withTimezone: true, mode: "string" }),
  hiddenReason: text("hidden_reason"),
  createdAt: createdAt(),
}, (t) => [check("reviews_rating_chk", sql`${t.rating} between 1 and 5`)]);

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  vanId: integer("van_id").notNull().references(() => vans.id),
  renterId: integer("renter_id").notNull().references(() => users.id),
  hostId: integer("host_id").notNull().references(() => users.id),
  createdAt: createdAt(),
}, (t) => [unique("conversations_van_renter_uq").on(t.vanId, t.renterId)]);

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: integer("sender_id").notNull().references(() => users.id),
  body: text("body").notNull().default(""),
  offerPricePerDay: integer("offer_price_per_day"),
  offerStatus: offerStatusEnum("offer_status"),
  createdAt: createdAt(),
}, (t) => [index("messages_conversation_idx").on(t.conversationId)]);

// ---------- community: campervan circuits and travel stories ----------

export const difficultyEnum = pgEnum("circuit_difficulty", ["easy", "moderate", "challenging"]);

// A curated road-trip route across India, made of famous stops. Travellers follow it and check off stops.
export const circuits = pgTable("circuits", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  region: text("region").notNull(), // "Himalaya", "West coast"...
  states: text("states").array().notNull().default(sql`'{}'::text[]`),
  startCity: text("start_city").notNull(), // must exist in lib/places.ts so we can find vans nearby
  endCity: text("end_city").notNull(),
  days: integer("days").notNull(),
  distanceKm: integer("distance_km").notNull(),
  bestSeason: text("best_season").notNull().default(""),
  difficulty: difficultyEnum("difficulty").notNull().default("moderate"),
  coverUrl: text("cover_url"),
  tone: text("tone").notNull().default("from-orange-500 to-rose-500"), // Tailwind gradient for cards
  badgeName: text("badge_name").notNull(), // earned on completing every stop
  tips: text("tips").array().notNull().default(sql`'{}'::text[]`),
  createdAt: createdAt(),
});

// A point on the map travellers go to: a pass, a lake, a fort, a beach town. Circuits are built from
// places, and later campsites, fuel stops and van-friendly parking can be added as more kinds of place.
export const places = pgTable("places", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  state: text("state").notNull().default(""),
  kind: text("kind").notNull().default("town"), // keys from lib/place-kinds.ts
  blurb: text("blurb").notNull().default(""),
  campTip: text("camp_tip").notNull().default(""), // where to park the van overnight
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  createdAt: createdAt(),
}, (t) => [index("places_kind_idx").on(t.kind)]);

export const circuitStops = pgTable("circuit_stops", {
  id: serial("id").primaryKey(),
  circuitId: integer("circuit_id").notNull().references(() => circuits.id, { onDelete: "cascade" }),
  placeId: integer("place_id").notNull().references(() => places.id),
  sort: integer("sort").notNull(),
  note: text("note").notNull().default(""), // what to do here on this circuit
}, (t) => [index("circuit_stops_circuit_idx").on(t.circuitId, t.sort), unique("circuit_stops_place_uq").on(t.circuitId, t.placeId)]);

// A traveller following a circuit. completed_at is set once every stop is checked off.
export const circuitFollows = pgTable("circuit_follows", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  circuitId: integer("circuit_id").notNull().references(() => circuits.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true, mode: "string" }),
}, (t) => [unique("circuit_follows_uq").on(t.userId, t.circuitId)]);

// "I've been here." Check-ins are per place, so a place shared by two circuits counts for both.
export const placeCheckins = pgTable("place_checkins", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  placeId: integer("place_id").notNull().references(() => places.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [unique("place_checkins_uq").on(t.userId, t.placeId)]);

// A traveller's trip write-up. Body is plain text: blank lines split paragraphs, "## " starts a
// heading, and a line that is only a YouTube link becomes an embedded video.
export const stories = pgTable("stories", {
  id: serial("id").primaryKey(),
  authorId: integer("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  body: text("body").notNull().default(""),
  coverUrl: text("cover_url"),
  videoIds: text("video_ids").array().notNull().default(sql`'{}'::text[]`), // YouTube ids, featured at the top
  circuitId: integer("circuit_id").references(() => circuits.id, { onDelete: "set null" }),
  vanId: integer("van_id").references(() => vans.id, { onDelete: "set null" }),
  tripDays: integer("trip_days"),
  tripMonth: text("trip_month"), // "2026-10"
  // Taken down by the Camper India team (see admin_actions). Hidden from everyone but the owner and admins.
  hiddenAt: timestamp("hidden_at", { withTimezone: true, mode: "string" }),
  hiddenReason: text("hidden_reason"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, (t) => [index("stories_circuit_idx").on(t.circuitId), index("stories_van_idx").on(t.vanId), index("stories_author_idx").on(t.authorId)]);

// "Cheers" on a story: one per reader.
export const storyCheers = pgTable("story_cheers", {
  id: serial("id").primaryKey(),
  storyId: integer("story_id").notNull().references(() => stories.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [unique("story_cheers_uq").on(t.storyId, t.userId)]);

// ---------- builders: workshops that convert vans, and quote requests to them ----------

// A campervan builder's (or rental company's) public profile, shown at /builders/<slug> (short link /b/<slug>).
// Any account can own one (a host who also builds vans keeps their host role). Services and base vehicles are
// keys from lib/builders.ts. Pages the Camper India team prefilled from public facts have no owner until the
// business claims them (see builder_claims); claiming sets owner_id and claimed_at.
export const builders = pgTable("builders", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").references(() => users.id, { onDelete: "cascade" }).unique(), // null = unclaimed
  kind: text("kind").notNull().default("builder"), // "builder" | "rental" | "both" (builds and rents vans)
  prefilled: boolean("prefilled").notNull().default(false), // started by the Camper India team, not the business
  claimedAt: timestamp("claimed_at", { withTimezone: true, mode: "string" }),
  // The business's public email, from their own site. Never shown; a Google sign-in with it claims the page.
  contactEmail: text("contact_email"),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(), // workshop / brand name
  tagline: text("tagline").notNull().default(""),
  about: text("about").notNull().default(""),
  city: text("city").notNull(),
  state: text("state").notNull().default(""),
  services: text("services").array().notNull().default(sql`'{}'::text[]`),
  baseVehicles: text("base_vehicles").array().notNull().default(sql`'{}'::text[]`),
  priceFrom: integer("price_from"), // INR, a typical full build at the low end
  priceTo: integer("price_to"),
  leadWeeks: integer("lead_weeks"), // usual weeks from go-ahead to hand-over
  buildsDone: integer("builds_done"),
  since: integer("since"), // year they started building
  phone: text("phone"), // WhatsApp business number, shown once a quote is accepted; on unclaimed pages, used to verify a claim
  website: text("website"),
  instagram: text("instagram"), // handle, without @
  videoIds: text("video_ids").array().notNull().default(sql`'{}'::text[]`), // YouTube build tours
  coverUrl: text("cover_url"),
  verified: boolean("verified").notNull().default(false), // checked by the Camper India team
  // Taken down by the Camper India team (see admin_actions). Hidden from everyone but the owner and admins.
  hiddenAt: timestamp("hidden_at", { withTimezone: true, mode: "string" }),
  hiddenReason: text("hidden_reason"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, (t) => [index("builders_city_idx").on(t.city)]);

// Portfolio photos of finished builds.
export const builderMedia = pgTable("builder_media", {
  id: serial("id").primaryKey(),
  builderId: integer("builder_id").notNull().references(() => builders.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  caption: text("caption").notNull().default(""),
  sort: integer("sort").notNull().default(0),
}, (t) => [index("builder_media_builder_idx").on(t.builderId, t.sort)]);

// new → quoted (builder sent a price) → accepted / declined (by the requester), or closed by either side.
export const quoteStatusEnum = pgEnum("quote_status", ["new", "quoted", "accepted", "declined", "closed"]);

// Someone asking a builder what their van would cost. The conversation lives in quote_messages.
export const quoteRequests = pgTable("quote_requests", {
  id: serial("id").primaryKey(),
  builderId: integer("builder_id").notNull().references(() => builders.id, { onDelete: "cascade" }),
  requesterId: integer("requester_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  baseVehicle: text("base_vehicle").notNull(), // a key from lib/builders.ts, or "other"
  ownsVehicle: boolean("owns_vehicle").notNull().default(false),
  services: text("services").array().notNull().default(sql`'{}'::text[]`),
  sleeps: integer("sleeps"),
  budget: integer("budget"), // INR, upper end of what they want to spend
  timeline: text("timeline").notNull().default("exploring"), // key from lib/builders.ts
  city: text("city").notNull().default(""),
  details: text("details").notNull().default(""),
  contactPhone: text("contact_phone"), // E.164; shared with the builder
  vanId: integer("van_id").references(() => vans.id, { onDelete: "set null" }), // "I want one like this van"
  status: quoteStatusEnum("status").notNull().default("new"),
  quotedAmount: integer("quoted_amount"), // latest price the builder quoted
  quotedWeeks: integer("quoted_weeks"),
  builderSeenAt: timestamp("builder_seen_at", { withTimezone: true, mode: "string" }),
  requesterSeenAt: timestamp("requester_seen_at", { withTimezone: true, mode: "string" }),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
}, (t) => [index("quote_requests_builder_idx").on(t.builderId, t.status), index("quote_requests_requester_idx").on(t.requesterId)]);

export const quoteMessages = pgTable("quote_messages", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").notNull().references(() => quoteRequests.id, { onDelete: "cascade" }),
  senderId: integer("sender_id").notNull().references(() => users.id),
  body: text("body").notNull().default(""),
  amount: integer("amount"), // set when this message is a price quote
  weeks: integer("weeks"),
  createdAt: createdAt(),
}, (t) => [index("quote_messages_quote_idx").on(t.quoteId)]);

// ---------- admin: moderation audit trail ----------

// Every admin action (hide, restore, suspend, verify...), with who did it and why. Never deleted.
export const adminActions = pgTable("admin_actions", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => users.id, { onDelete: "set null" }),
  adminEmail: text("admin_email").notNull(), // kept even if the admin account goes away
  action: text("action").notNull(), // "hide", "restore", "suspend", "unsuspend", "verify", "unverify"
  targetType: text("target_type").notNull(), // "van", "story", "builder", "review", "user"
  targetId: integer("target_id").notNull(),
  targetLabel: text("target_label").notNull().default(""), // title or name at the time, for the log
  reason: text("reason").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [index("admin_actions_target_idx").on(t.targetType, t.targetId), index("admin_actions_created_idx").on(t.createdAt)]);

// Requests about prefilled pages: a business claiming its page, or asking for it to be taken down.
// Claims that can't be proven on the spot (matching Google email, phone, or a WhatsApp code to the listed
// number) wait here for the Camper India team at /admin/claims.
export const builderClaims = pgTable("builder_claims", {
  id: serial("id").primaryKey(),
  builderId: integer("builder_id").notNull().references(() => builders.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }), // null for take-down requests from people not signed in
  kind: text("kind").notNull(), // "claim", or "remove" / "fix" (someone asks us to take the page down or correct it)
  method: text("method").notNull(), // how it was proven: "email" | "phone" | "otp" | "review"
  status: text("status").notNull().default("pending"), // "pending" | "approved" | "rejected"
  name: text("name").notNull().default(""),
  role: text("role").notNull().default(""), // e.g. founder, manager
  contact: text("contact").notNull().default(""), // phone or email to reach them
  note: text("note").notNull().default(""),
  decidedAt: timestamp("decided_at", { withTimezone: true, mode: "string" }),
  decidedBy: text("decided_by"), // admin email
  createdAt: createdAt(),
}, (t) => [index("builder_claims_status_idx").on(t.status, t.createdAt), index("builder_claims_builder_idx").on(t.builderId)]);

// Builds a business has posted on its own YouTube channel or Instagram, shown on its page through the
// platforms' official embeds (never copied or rehosted), credited to them with a link back. Showcase
// only: nothing here is bookable. The Camper India team adds them to unclaimed pages (scripts/
// prefill-builders-data.mjs); owners can remove any of them, and a removed one is never added back.
export const builderEmbeds = pgTable("builder_embeds", {
  id: serial("id").primaryKey(),
  builderId: integer("builder_id").notNull().references(() => builders.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // "youtube" (ref = video id) | "instagram" (ref = post or reel shortcode)
  ref: text("ref").notNull(),
  title: text("title").notNull().default(""), // what the van is, in a few words
  author: text("author").notNull().default(""), // channel name or @handle the post is from
  sort: integer("sort").notNull().default(0),
  removedAt: timestamp("removed_at", { withTimezone: true, mode: "string" }),
  createdAt: createdAt(),
}, (t) => [unique("builder_embeds_ref_uq").on(t.builderId, t.kind, t.ref)]);
