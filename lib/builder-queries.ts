import "server-only";
import { and, asc, desc, eq, ilike, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "./db";

const { builders, builderMedia, builderEmbeds, quoteRequests, quoteMessages, users } = schema;

const coverSql = sql<string | null>`coalesce(${builders.coverUrl}, (SELECT url FROM builder_media m WHERE m.builder_id = "builders"."id" ORDER BY sort LIMIT 1))`;

export interface BuilderCard {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  city: string;
  state: string;
  services: string[];
  baseVehicles: string[];
  priceFrom: number | null;
  priceTo: number | null;
  leadWeeks: number | null;
  buildsDone: number | null;
  verified: boolean;
  kind: string;
  claimed: boolean;
  cover: string | null;
  photos: number;
}

export async function listBuilders(f: { q?: string; service?: string; vehicle?: string; limit?: number; claimedOnly?: boolean } = {}): Promise<BuilderCard[]> {
  const where: (SQL | undefined)[] = [isNull(builders.hiddenAt)];
  if (f.claimedOnly) where.push(isNotNull(builders.ownerId));
  if (f.q) where.push(or(ilike(builders.city, `%${f.q}%`), ilike(builders.state, `%${f.q}%`), ilike(builders.name, `%${f.q}%`)));
  if (f.service) where.push(sql`${f.service} = ANY(${builders.services})`);
  if (f.vehicle) where.push(sql`${f.vehicle} = ANY(${builders.baseVehicles})`);
  const rows = await db
    .select({
      id: builders.id, slug: builders.slug, name: builders.name, tagline: builders.tagline, city: builders.city, state: builders.state,
      services: builders.services, baseVehicles: builders.baseVehicles, priceFrom: builders.priceFrom, priceTo: builders.priceTo,
      leadWeeks: builders.leadWeeks, buildsDone: builders.buildsDone, verified: builders.verified, cover: coverSql,
      kind: builders.kind, claimed: sql<boolean>`${builders.ownerId} IS NOT NULL`,
      photos: sql<number>`(SELECT count(*)::int FROM builder_media m WHERE m.builder_id = "builders"."id")`,
    })
    .from(builders)
    .where(and(...where))
    // Businesses on Camper India before unclaimed pages; then verified, the most complete profiles, newest.
    .orderBy(desc(sql`${builders.ownerId} IS NOT NULL`), desc(builders.verified), desc(sql`(SELECT count(*) FROM builder_media m WHERE m.builder_id = "builders"."id")`), desc(builders.id))
    .limit(f.limit ?? 200);
  return rows;
}

export async function getBuilderBySlug(slug: string) {
  const b = await db.query.builders.findFirst({ where: eq(builders.slug, slug) });
  if (!b) return null;
  const media = await db.select().from(builderMedia).where(eq(builderMedia.builderId, b.id)).orderBy(asc(builderMedia.sort), asc(builderMedia.id));
  const [stats] = await db
    .select({
      requests: sql<number>`count(*)::int`,
      replied: sql<number>`count(*) FILTER (WHERE ${quoteRequests.status} <> 'new')::int`,
    })
    .from(quoteRequests)
    .where(eq(quoteRequests.builderId, b.id));
  const embeds = await builderEmbedsOf(b.id);
  return { ...b, media, stats, embeds };
}

/** Their own YouTube videos and Instagram posts shown on the page (removed ones left out). */
export const builderEmbedsOf = (builderId: number) =>
  db.select().from(builderEmbeds).where(and(eq(builderEmbeds.builderId, builderId), isNull(builderEmbeds.removedAt))).orderBy(asc(builderEmbeds.sort), asc(builderEmbeds.id));

export const builderOf = (userId: number) => db.query.builders.findFirst({ where: eq(builders.ownerId, userId) });

export async function builderMediaOf(builderId: number) {
  return db.select().from(builderMedia).where(eq(builderMedia.builderId, builderId)).orderBy(asc(builderMedia.sort), asc(builderMedia.id));
}

const quoteRow = {
  quote: quoteRequests,
  builderName: builders.name,
  builderSlug: builders.slug,
  builderCity: builders.city,
  builderOwnerId: builders.ownerId,
  builderCover: coverSql,
  requesterName: users.name,
  requesterCity: users.city,
};
export type QuoteRow = Awaited<ReturnType<typeof listQuotes>>[number];

/** Quote requests a builder received, or that a person sent. Newest activity first. */
export async function listQuotes(f: { builderId?: number; requesterId?: number }) {
  return db
    .select(quoteRow)
    .from(quoteRequests)
    .innerJoin(builders, eq(builders.id, quoteRequests.builderId))
    .innerJoin(users, eq(users.id, quoteRequests.requesterId))
    .where(f.builderId ? eq(quoteRequests.builderId, f.builderId) : eq(quoteRequests.requesterId, f.requesterId!))
    .orderBy(desc(quoteRequests.updatedAt));
}

/** One quote request, if `userId` is its requester or the builder's owner. */
export async function getQuoteFor(id: number, userId: number) {
  const [row] = await db
    .select({ ...quoteRow, requesterPhone: users.phone, requesterUnverifiedPhone: users.unverifiedPhone, builderPhone: builders.phone })
    .from(quoteRequests)
    .innerJoin(builders, eq(builders.id, quoteRequests.builderId))
    .innerJoin(users, eq(users.id, quoteRequests.requesterId))
    .where(and(eq(quoteRequests.id, id), or(eq(quoteRequests.requesterId, userId), eq(builders.ownerId, userId))));
  if (!row) return null;
  const messages = await db.select().from(quoteMessages).where(eq(quoteMessages.quoteId, id)).orderBy(asc(quoteMessages.id));
  return { ...row, messages };
}

/** Has something happened on this quote since this side last opened it? */
export const isUnread = (q: { updatedAt: string; builderSeenAt: string | null; requesterSeenAt: string | null }, side: "builder" | "requester") => {
  const seen = side === "builder" ? q.builderSeenAt : q.requesterSeenAt;
  return !seen || new Date(q.updatedAt) > new Date(seen);
};

/** For the nav: the viewer's workshop (if any) and unread quote counts on each side. */
export async function quoteNav(userId: number) {
  const b = await builderOf(userId);
  const [row] = await db
    .select({
      sent: sql<number>`count(*) FILTER (WHERE ${quoteRequests.requesterId} = ${userId})::int`,
      requesterUnread: sql<number>`count(*) FILTER (WHERE ${quoteRequests.requesterId} = ${userId} AND ${quoteRequests.requesterSeenAt} < ${quoteRequests.updatedAt})::int`,
      builderUnread: sql<number>`count(*) FILTER (WHERE ${quoteRequests.builderId} = ${b?.id ?? 0} AND (${quoteRequests.builderSeenAt} IS NULL OR ${quoteRequests.builderSeenAt} < ${quoteRequests.updatedAt}))::int`,
    })
    .from(quoteRequests)
    .where(or(eq(quoteRequests.requesterId, userId), eq(quoteRequests.builderId, b?.id ?? 0)));
  return { builder: b ?? null, sent: row?.sent ?? 0, requesterUnread: row?.requesterUnread ?? 0, builderUnread: row?.builderUnread ?? 0 };
}
