// PostgreSQL schema (Drizzle ORM). Change this file, then run `npm run db:generate`
// to create a migration in /drizzle and `npm run db:migrate` to apply it.
import { sql } from "drizzle-orm";
import {
  check, date, index, integer, jsonb, pgEnum, pgTable, real, serial, text, timestamp, unique,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["renter", "host"]);
export const vanTypeEnum = pgEnum("van_type", ["campervan", "motorhome", "caravan", "4x4"]);
export const mediaKindEnum = pgEnum("media_kind", ["image", "video", "embed"]);
export const bookingStatusEnum = pgEnum("booking_status", ["requested", "accepted", "declined", "cancelled", "completed"]);
export const offerStatusEnum = pgEnum("offer_status", ["pending", "accepted", "declined"]);

const createdAt = () => timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow();

// Every account has a verified phone number (E.164, e.g. +919876543210). People sign in with a
// WhatsApp code to that number or with Google; Google sign-ups must add and verify a phone first.
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(),
  phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
  email: text("email").unique(), // optional; set from Google
  googleSub: text("google_sub").unique(), // Google account id, once linked
  avatarUrl: text("avatar_url"),
  role: roleEnum("role").notNull(),
  city: text("city"),
  createdAt: createdAt(),
});

// Login sessions. The cookie holds a random token; only its SHA-256 hash is stored here.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256(token), hex
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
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
  createdAt: createdAt(),
}, (t) => [index("vans_city_idx").on(t.city), index("vans_host_idx").on(t.hostId)]);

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
