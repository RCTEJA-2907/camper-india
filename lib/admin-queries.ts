import "server-only";
import { and, desc, eq, ilike, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "./db";

// Read-only queries for the admin area. They see everything, hidden or not; only call them from
// pages that ran requireAdminPage().

const { users, vans, stories, builders, reviews, bookings, quoteRequests, adminActions } = schema;

const n = (q: string) => sql.raw(`(${q})::int`);

/** Headline counts for the overview. One round trip. */
export async function overviewCounts() {
  const week = "now() - interval '7 days'";
  const [row] = await db.execute<Record<string, number>>(sql`SELECT
    ${n("SELECT count(*) FROM users")} AS users,
    ${n(`SELECT count(*) FROM users WHERE created_at > ${week}`)} AS users_week,
    ${n("SELECT count(*) FROM users WHERE role = 'renter'")} AS renters,
    ${n("SELECT count(*) FROM users WHERE role = 'host'")} AS hosts,
    ${n("SELECT count(*) FROM users WHERE role = 'builder'")} AS builder_accounts,
    ${n("SELECT count(*) FROM users WHERE suspended_at IS NOT NULL")} AS suspended,
    ${n("SELECT count(*) FROM vans")} AS vans,
    ${n(`SELECT count(*) FROM vans WHERE created_at > ${week}`)} AS vans_week,
    ${n("SELECT count(*) FROM vans WHERE for_rent AND hidden_at IS NULL")} AS vans_for_rent,
    ${n("SELECT count(*) FROM vans WHERE NOT for_rent AND hidden_at IS NULL")} AS vans_showcase,
    ${n("SELECT count(*) FROM vans WHERE hidden_at IS NOT NULL")} AS vans_hidden,
    ${n("SELECT count(*) FROM builders")} AS builders,
    ${n("SELECT count(*) FROM builders WHERE verified")} AS builders_verified,
    ${n("SELECT count(*) FROM builders WHERE owner_id IS NULL")} AS builders_unclaimed,
    ${n("SELECT count(*) FROM builder_claims WHERE status = 'pending'")} AS claims_pending,
    ${n("SELECT count(*) FROM builders WHERE hidden_at IS NOT NULL")} AS builders_hidden,
    ${n("SELECT count(*) FROM quote_requests")} AS quotes,
    ${n("SELECT count(*) FROM quote_requests WHERE status IN ('new','quoted')")} AS quotes_open,
    ${n("SELECT count(*) FROM quote_requests WHERE status = 'accepted'")} AS quotes_accepted,
    ${n("SELECT count(*) FROM bookings")} AS bookings,
    ${n("SELECT count(*) FROM bookings WHERE status = 'requested'")} AS bookings_requested,
    ${n("SELECT count(*) FROM bookings WHERE status = 'accepted'")} AS bookings_accepted,
    ${n("SELECT count(*) FROM bookings WHERE status = 'completed'")} AS bookings_completed,
    ${n("SELECT coalesce(sum(coalesce(final_total, quoted_total)), 0) FROM bookings WHERE status IN ('accepted','completed')")} AS booking_value,
    ${n("SELECT count(*) FROM stories")} AS stories,
    ${n("SELECT count(*) FROM stories WHERE hidden_at IS NOT NULL")} AS stories_hidden,
    ${n("SELECT count(*) FROM reviews")} AS reviews,
    ${n("SELECT count(*) FROM reviews WHERE hidden_at IS NOT NULL")} AS reviews_hidden,
    ${n("SELECT count(*) FROM place_checkins")} AS checkins,
    ${n(`SELECT count(*) FROM place_checkins WHERE created_at > ${week}`)} AS checkins_week,
    ${n("SELECT count(*) FROM circuit_follows")} AS circuit_follows,
    ${n("SELECT count(*) FROM circuit_follows WHERE completed_at IS NOT NULL")} AS circuits_completed,
    ${n("SELECT count(*) FROM conversations")} AS conversations,
    ${n("SELECT count(*) FROM messages")} AS messages
  `).then((r) => r.rows);
  return row;
}

export type Activity = { kind: string; id: number; label: string; who: string | null; whoId: number | null; at: string; href: string };

/** The newest things that happened anywhere on the site. */
export async function recentActivity(limit = 40): Promise<Activity[]> {
  const r = await db.execute<Activity>(sql`
    SELECT * FROM (
      SELECT 'signup' AS kind, u.id, u.name || ' joined as ' || u.role AS label, u.name AS who, u.id AS "whoId", u.created_at AS at, '/admin/users/' || u.id AS href FROM users u
      UNION ALL
      SELECT 'van', v.id, v.title || ' · ' || v.city, u.name, u.id, v.created_at, '/vans/' || v.id FROM vans v JOIN users u ON u.id = v.host_id
      UNION ALL
      SELECT 'workshop', b.id, b.name || ' · ' || b.city, u.name, u.id, b.created_at, '/builders/' || b.slug FROM builders b JOIN users u ON u.id = b.owner_id
      UNION ALL
      SELECT 'story', s.id, s.title, u.name, u.id, s.created_at, '/stories/' || s.id FROM stories s JOIN users u ON u.id = s.author_id
      UNION ALL
      SELECT 'booking', bk.id, 'Booking request for ' || v.title || ' (' || bk.status || ')', u.name, u.id, bk.created_at, '/admin/bookings' FROM bookings bk JOIN vans v ON v.id = bk.van_id JOIN users u ON u.id = bk.renter_id
      UNION ALL
      SELECT 'quote', q.id, 'Quote request to ' || b.name || ' (' || q.status || ')', u.name, u.id, q.created_at, '/admin/quotes' FROM quote_requests q JOIN builders b ON b.id = q.builder_id JOIN users u ON u.id = q.requester_id
      UNION ALL
      SELECT 'review', r.id, r.rating || '★ on ' || v.title, u.name, u.id, r.created_at, '/admin/reviews' FROM reviews r JOIN vans v ON v.id = r.van_id JOIN users u ON u.id = r.user_id
      UNION ALL
      SELECT 'checkin', c.id, 'Checked in at ' || p.name, u.name, u.id, c.created_at, '/admin/users/' || u.id FROM place_checkins c JOIN places p ON p.id = c.place_id JOIN users u ON u.id = c.user_id
    ) a ORDER BY at DESC LIMIT ${limit}`);
  return r.rows;
}

const like = (q: string) => `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
export type Visibility = "all" | "visible" | "hidden";

export async function adminUsers(f: { q?: string; role?: string; suspended?: boolean }) {
  const where: (SQL | undefined)[] = [];
  if (f.q) where.push(or(ilike(users.name, like(f.q)), ilike(users.email, like(f.q)), ilike(users.phone, like(f.q)), ilike(users.unverifiedPhone, like(f.q)), ilike(users.city, like(f.q))));
  if (f.role === "renter" || f.role === "host" || f.role === "builder") where.push(eq(users.role, f.role));
  if (f.suspended) where.push(isNotNull(users.suspendedAt));
  return db
    .select({
      user: users,
      vans: sql<number>`(SELECT count(*)::int FROM vans v WHERE v.host_id = "users"."id")`,
      stories: sql<number>`(SELECT count(*)::int FROM stories s WHERE s.author_id = "users"."id")`,
      bookings: sql<number>`(SELECT count(*)::int FROM bookings b WHERE b.renter_id = "users"."id")`,
      workshop: sql<string | null>`(SELECT name FROM builders b WHERE b.owner_id = "users"."id")`,
      lastSeen: sql<string | null>`(SELECT max(created_at) FROM sessions s WHERE s.user_id = "users"."id")`,
    })
    .from(users)
    .where(and(...where))
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(300);
}

const vis = (col: typeof vans.hiddenAt | typeof stories.hiddenAt | typeof builders.hiddenAt | typeof reviews.hiddenAt, v?: Visibility) =>
  v === "hidden" ? isNotNull(col) : v === "visible" ? isNull(col) : undefined;

export async function adminVans(f: { q?: string; v?: Visibility; userId?: number }) {
  const where: (SQL | undefined)[] = [vis(vans.hiddenAt, f.v)];
  if (f.q) where.push(or(ilike(vans.title, like(f.q)), ilike(vans.city, like(f.q)), ilike(vans.state, like(f.q)), ilike(users.name, like(f.q))));
  if (f.userId) where.push(eq(vans.hostId, f.userId));
  return db
    .select({
      van: vans, hostName: users.name, hostId: users.id, hostSuspended: users.suspendedAt,
      builderName: builders.name,
      cover: sql<string | null>`(SELECT url FROM van_media m WHERE m.van_id = "vans"."id" AND m.kind = 'image' ORDER BY sort LIMIT 1)`,
      photos: sql<number>`(SELECT count(*)::int FROM van_media m WHERE m.van_id = "vans"."id")`,
      bookings: sql<number>`(SELECT count(*)::int FROM bookings b WHERE b.van_id = "vans"."id")`,
    })
    .from(vans)
    .innerJoin(users, eq(users.id, vans.hostId))
    .leftJoin(builders, eq(builders.id, vans.builderId))
    .where(and(...where))
    .orderBy(desc(vans.createdAt), desc(vans.id))
    .limit(300);
}

export async function adminBuilders(f: { q?: string; v?: Visibility; userId?: number }) {
  const where: (SQL | undefined)[] = [vis(builders.hiddenAt, f.v)];
  if (f.q) where.push(or(ilike(builders.name, like(f.q)), ilike(builders.city, like(f.q)), ilike(users.name, like(f.q))));
  if (f.userId) where.push(eq(builders.ownerId, f.userId));
  return db
    .select({
      builder: builders, ownerName: users.name, ownerId: users.id, ownerEmail: users.email,
      vans: sql<number>`(SELECT count(*)::int FROM vans v WHERE v.builder_id = "builders"."id")`,
      quotes: sql<number>`(SELECT count(*)::int FROM quote_requests q WHERE q.builder_id = "builders"."id")`,
      photos: sql<number>`(SELECT count(*)::int FROM builder_media m WHERE m.builder_id = "builders"."id")`,
    })
    .from(builders)
    .leftJoin(users, eq(users.id, builders.ownerId))
    .where(and(...where))
    .orderBy(desc(builders.createdAt), desc(builders.id))
    .limit(300);
}

export async function adminStories(f: { q?: string; v?: Visibility; userId?: number }) {
  const where: (SQL | undefined)[] = [vis(stories.hiddenAt, f.v)];
  if (f.q) where.push(or(ilike(stories.title, like(f.q)), ilike(stories.body, like(f.q)), ilike(users.name, like(f.q))));
  if (f.userId) where.push(eq(stories.authorId, f.userId));
  return db
    .select({
      story: { id: stories.id, title: stories.title, excerpt: stories.excerpt, createdAt: stories.createdAt, hiddenAt: stories.hiddenAt, hiddenReason: stories.hiddenReason, videoIds: stories.videoIds },
      authorName: users.name, authorId: users.id,
      cheers: sql<number>`(SELECT count(*)::int FROM story_cheers c WHERE c.story_id = "stories"."id")`,
    })
    .from(stories)
    .innerJoin(users, eq(users.id, stories.authorId))
    .where(and(...where))
    .orderBy(desc(stories.createdAt), desc(stories.id))
    .limit(300);
}

export async function adminReviews(f: { q?: string; v?: Visibility; userId?: number }) {
  const where: (SQL | undefined)[] = [vis(reviews.hiddenAt, f.v)];
  if (f.q) where.push(or(ilike(reviews.comment, like(f.q)), ilike(vans.title, like(f.q)), ilike(users.name, like(f.q))));
  if (f.userId) where.push(eq(reviews.userId, f.userId));
  return db
    .select({ review: reviews, vanTitle: vans.title, vanId: vans.id, authorName: users.name, authorId: users.id })
    .from(reviews)
    .innerJoin(vans, eq(vans.id, reviews.vanId))
    .innerJoin(users, eq(users.id, reviews.userId))
    .where(and(...where))
    .orderBy(desc(reviews.createdAt), desc(reviews.id))
    .limit(300);
}

export async function adminBookings(f: { status?: string; userId?: number }) {
  const where: (SQL | undefined)[] = [];
  if (f.status) where.push(sql`${bookings.status} = ${f.status}`);
  if (f.userId) where.push(or(eq(bookings.renterId, f.userId), eq(vans.hostId, f.userId)));
  return db
    .select({
      booking: bookings, vanTitle: vans.title, vanId: vans.id, renterName: users.name, renterId: users.id,
      hostName: sql<string>`(SELECT name FROM users h WHERE h.id = ${vans.hostId})`, hostId: vans.hostId,
    })
    .from(bookings)
    .innerJoin(vans, eq(vans.id, bookings.vanId))
    .innerJoin(users, eq(users.id, bookings.renterId))
    .where(and(...where))
    .orderBy(desc(bookings.createdAt), desc(bookings.id))
    .limit(300);
}

export async function adminQuotes(f: { status?: string; userId?: number }) {
  const where: (SQL | undefined)[] = [];
  if (f.status) where.push(sql`${quoteRequests.status} = ${f.status}`);
  if (f.userId) where.push(or(eq(quoteRequests.requesterId, f.userId), eq(builders.ownerId, f.userId)));
  return db
    .select({
      quote: quoteRequests, builderName: builders.name, builderSlug: builders.slug, builderOwnerId: builders.ownerId,
      requesterName: users.name, requesterId: users.id,
      messages: sql<number>`(SELECT count(*)::int FROM quote_messages m WHERE m.quote_id = "quote_requests"."id")`,
    })
    .from(quoteRequests)
    .innerJoin(builders, eq(builders.id, quoteRequests.builderId))
    .innerJoin(users, eq(users.id, quoteRequests.requesterId))
    .where(and(...where))
    .orderBy(desc(quoteRequests.createdAt), desc(quoteRequests.id))
    .limit(300);
}

export async function adminLog(f: { targetType?: string; targetId?: number; limit?: number } = {}) {
  const where: (SQL | undefined)[] = [];
  if (f.targetType) where.push(eq(adminActions.targetType, f.targetType));
  if (f.targetId) where.push(eq(adminActions.targetId, f.targetId));
  return db.select().from(adminActions).where(and(...where)).orderBy(desc(adminActions.createdAt), desc(adminActions.id)).limit(f.limit ?? 300);
}

/** Claims of prefilled pages and requests to change or take them down. Waiting ones first. */
export async function adminClaims(f: { status?: string } = {}) {
  const { builderClaims } = schema;
  return db
    .select({
      claim: builderClaims, builderName: builders.name, builderSlug: builders.slug, builderOwnerId: builders.ownerId,
      builderHidden: builders.hiddenAt, builderPhone: builders.phone, builderEmail: builders.contactEmail,
      userName: users.name, userEmail: users.email, userPhone: users.phone,
    })
    .from(builderClaims)
    .innerJoin(builders, eq(builders.id, builderClaims.builderId))
    .leftJoin(users, eq(users.id, builderClaims.userId))
    .where(f.status ? eq(builderClaims.status, f.status) : undefined)
    .orderBy(sql`${builderClaims.status} = 'pending' DESC`, desc(builderClaims.createdAt))
    .limit(300);
}
