import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "./db";
import type { Van } from "./types";

const { vans, vanMedia, reviews, users, messages, conversations } = schema;

export type VanCard = Van & { cover: string | null; rating: number | null; reviewCount: number; builderName: string | null; builderSlug: string | null };

export interface VanFilters {
  city?: string;
  sleeps?: number;
  type?: string;
  hostId?: number;
  /** Vans this workshop built (for rent and showcase). */
  builderId?: number;
  /** Only vans free for the whole [start, end) range. */
  start?: string;
  end?: string;
  /** Include vans the team has hidden (for the owner's own dashboards). */
  includeHidden?: boolean;
}

export async function listVans(f: VanFilters = {}): Promise<VanCard[]> {
  const where = [];
  if (f.city) where.push(sql`(${vans.city} ILIKE ${"%" + f.city + "%"} OR ${vans.state} ILIKE ${"%" + f.city + "%"})`);
  if (f.sleeps) where.push(sql`${vans.sleeps} >= ${f.sleeps}`);
  if (f.type) where.push(sql`${vans.type} = ${f.type}`);
  // Qualified on purpose: with no join, Drizzle prints a bare "id", which the subqueries below would read as their own id.
  const vanId = sql.raw(`"vans"."id"`);
  if (!f.includeHidden) where.push(isNull(vans.hiddenAt));
  if (f.hostId) where.push(eq(vans.hostId, f.hostId));
  if (f.builderId) where.push(eq(vans.builderId, f.builderId));
  // Showcase-only builds appear on their owner's and builder's pages, never in rental search.
  if (!f.hostId && !f.builderId) where.push(eq(vans.forRent, true));
  if (f.start && f.end && f.end > f.start) {
    where.push(sql`NOT EXISTS (SELECT 1 FROM bookings b WHERE b.van_id = ${vanId}
      AND b.status IN ('accepted','completed') AND b.start_date < ${f.end} AND b.end_date > ${f.start})`);
    where.push(sql`NOT EXISTS (SELECT 1 FROM van_blocks k WHERE k.van_id = ${vanId}
      AND k.start_date < ${f.end} AND k.end_date > ${f.start})`);
    where.push(sql`${vans.minDays} <= (${f.end}::date - ${f.start}::date)`);
  }
  const rows = await db
    .select({
      van: vans,
      cover: sql<string | null>`(SELECT url FROM van_media m WHERE m.van_id = ${vanId} AND m.kind = 'image' ORDER BY sort LIMIT 1)`,
      rating: sql<string | null>`(SELECT AVG(rating) FROM reviews r WHERE r.van_id = ${vanId} AND r.hidden_at IS NULL)`,
      reviewCount: sql<number>`(SELECT COUNT(*)::int FROM reviews r WHERE r.van_id = ${vanId} AND r.hidden_at IS NULL)`,
      builderName: sql<string | null>`(SELECT name FROM builders bl WHERE bl.id = "vans"."builder_id")`,
      builderSlug: sql<string | null>`(SELECT slug FROM builders bl WHERE bl.id = "vans"."builder_id")`,
    })
    .from(vans)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(vans.createdAt), desc(vans.id));
  return rows.map((r) => ({ ...r.van, cover: r.cover, rating: r.rating ? Number(r.rating) : null, reviewCount: r.reviewCount, builderName: r.builderName, builderSlug: r.builderSlug }));
}

export async function getVan(id: number) {
  const [row] = await db
    .select({
      van: vans, hostName: users.name, hostCity: users.city,
      builder: { id: schema.builders.id, name: schema.builders.name, slug: schema.builders.slug, city: schema.builders.city, verified: schema.builders.verified, ownerId: schema.builders.ownerId, hiddenAt: schema.builders.hiddenAt },
    })
    .from(vans)
    .innerJoin(users, eq(users.id, vans.hostId))
    .leftJoin(schema.builders, eq(schema.builders.id, vans.builderId))
    .where(eq(vans.id, id));
  if (!row) return null;
  const [media, revs] = await Promise.all([
    db.select().from(vanMedia).where(eq(vanMedia.vanId, id)).orderBy(asc(vanMedia.sort)),
    db
      .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, name: users.name })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .where(and(eq(reviews.vanId, id), isNull(reviews.hiddenAt)))
      .orderBy(desc(reviews.id)),
  ]);
  const rating = revs.length ? revs.reduce((s, r) => s + r.rating, 0) / revs.length : null;
  // A hidden workshop isn't credited on the van's page (its owner still sees the van as theirs).
  const builder = row.builder && !row.builder.hiddenAt ? row.builder : null;
  return { van: row.van, hostName: row.hostName, builder, builderOwnerId: row.builder?.ownerId ?? null, media, reviews: revs, rating };
}

/** Price per day for this renter: an offer accepted in chat beats the listed price. */
export async function agreedPrice(van: Pick<Van, "id" | "pricePerDay">, renterId: number): Promise<number> {
  const [offer] = await db
    .select({ price: messages.offerPricePerDay })
    .from(messages)
    .innerJoin(conversations, eq(conversations.id, messages.conversationId))
    .where(and(eq(conversations.vanId, van.id), eq(conversations.renterId, renterId), eq(messages.offerStatus, "accepted")))
    .orderBy(desc(messages.id))
    .limit(1);
  return offer?.price ?? van.pricePerDay;
}

export type BookingRow = Awaited<ReturnType<typeof listBookings>>[number];

/** Bookings for a renter (renterId) or for all of a host's vans (hostId). */
export async function listBookings(by: { renterId?: number; hostId?: number; vanId?: number }) {
  const { bookings } = schema;
  const renter = sql<string>`(SELECT name FROM users u WHERE u.id = ${bookings.renterId})`;
  const where = [];
  if (by.renterId) where.push(eq(bookings.renterId, by.renterId));
  if (by.hostId) where.push(eq(vans.hostId, by.hostId));
  if (by.vanId) where.push(eq(bookings.vanId, by.vanId));
  return db
    .select({
      booking: bookings,
      vanTitle: vans.title,
      vanCity: vans.city,
      hostId: vans.hostId,
      hostName: users.name,
      renterName: renter,
      cover: sql<string | null>`(SELECT url FROM van_media m WHERE m.van_id = ${vans.id} AND m.kind = 'image' ORDER BY sort LIMIT 1)`,
      reviewed: sql<boolean>`EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = ${bookings.id})`,
    })
    .from(bookings)
    .innerJoin(vans, eq(vans.id, bookings.vanId))
    .innerJoin(users, eq(users.id, vans.hostId))
    .where(and(...where))
    .orderBy(asc(bookings.startDate));
}
