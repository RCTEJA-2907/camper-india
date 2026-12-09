import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "./db";
import { listVans, type VanCard } from "./queries";
import { cityCoords, haversineKm } from "./places";
import { badgesFor, type Badge } from "./badges";
import type { Circuit } from "./types";

const { circuits, circuitStops, places, circuitFollows, placeCheckins, stories, storyCheers, users, vans } = schema;

export type CircuitCard = Circuit & {
  stopCount: number;
  travellers: number;
  finishers: number;
  storyCount: number;
  done: number; // stops this user has checked in at
  following: boolean;
  completedAt: string | null;
};

export async function listCircuits(userId?: number): Promise<CircuitCard[]> {
  const uid = userId ?? 0;
  const cid = sql.raw(`"circuits"."id"`);
  const rows = await db
    .select({
      c: circuits,
      stopCount: sql<number>`(SELECT COUNT(*)::int FROM circuit_stops s WHERE s.circuit_id = ${cid})`,
      travellers: sql<number>`(SELECT COUNT(*)::int FROM circuit_follows f WHERE f.circuit_id = ${cid})`,
      finishers: sql<number>`(SELECT COUNT(*)::int FROM circuit_follows f WHERE f.circuit_id = ${cid} AND f.completed_at IS NOT NULL)`,
      storyCount: sql<number>`(SELECT COUNT(*)::int FROM stories st WHERE st.circuit_id = ${cid})`,
      done: sql<number>`(SELECT COUNT(*)::int FROM circuit_stops s JOIN place_checkins k ON k.place_id = s.place_id AND k.user_id = ${uid} WHERE s.circuit_id = ${cid})`,
      following: sql<boolean>`EXISTS (SELECT 1 FROM circuit_follows f WHERE f.circuit_id = ${cid} AND f.user_id = ${uid})`,
      completedAt: sql<string | null>`(SELECT completed_at FROM circuit_follows f WHERE f.circuit_id = ${cid} AND f.user_id = ${uid})`,
    })
    .from(circuits)
    .orderBy(asc(circuits.id));
  return rows.map(({ c, ...r }) => ({ ...c, ...r }));
}

export async function getCircuit(slug: string, userId?: number) {
  const all = await listCircuits(userId);
  const circuit = all.find((c) => c.slug === slug);
  if (!circuit) return null;
  const stops = await db
    .select({
      stopId: circuitStops.id,
      sort: circuitStops.sort,
      note: circuitStops.note,
      place: places,
      checkedAt: sql<string | null>`(SELECT created_at FROM place_checkins k WHERE k.place_id = ${places.id} AND k.user_id = ${userId ?? 0})`,
    })
    .from(circuitStops)
    .innerJoin(places, eq(places.id, circuitStops.placeId))
    .where(eq(circuitStops.circuitId, circuit.id))
    .orderBy(asc(circuitStops.sort));
  return { circuit, stops };
}

export type NearbyVan = VanCard & { distanceKm: number | null };

/** Vans close to where a circuit starts. Falls back to the nearest few when nothing is within reach. */
export async function vansNearCircuit(c: Pick<Circuit, "startCity">, firstStop: [number, number] | null, dates?: { start: string; end: string }) {
  const origin = cityCoords(c.startCity) ?? firstStop;
  const vanList = await listVans(dates ?? {});
  const withDist: NearbyVan[] = vanList.map((v) => {
    const at = cityCoords(v.city);
    return { ...v, distanceKm: origin && at ? haversineKm(origin, at) : null };
  });
  withDist.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
  const near = withDist.filter((v) => v.distanceKm !== null && v.distanceKm <= 450);
  return near.length ? { vans: near.slice(0, 4), close: true } : { vans: withDist.slice(0, 3), close: false };
}

export type StoryCard = Awaited<ReturnType<typeof listStories>>[number];

export async function listStories(f: { circuitId?: number; vanId?: number; authorId?: number; limit?: number } = {}) {
  const where = [isNull(stories.hiddenAt)];
  if (f.circuitId) where.push(eq(stories.circuitId, f.circuitId));
  if (f.vanId) where.push(eq(stories.vanId, f.vanId));
  if (f.authorId) where.push(eq(stories.authorId, f.authorId));
  const q = db
    .select({
      id: stories.id,
      title: stories.title,
      excerpt: stories.excerpt,
      coverUrl: stories.coverUrl,
      videoIds: stories.videoIds,
      tripDays: stories.tripDays,
      tripMonth: stories.tripMonth,
      createdAt: stories.createdAt,
      body: stories.body,
      authorId: users.id,
      authorName: users.name,
      authorCity: users.city,
      circuitSlug: circuits.slug,
      circuitTitle: circuits.title,
      circuitCover: circuits.coverUrl,
      vanId: vans.id,
      vanTitle: vans.title,
      cheers: sql<number>`(SELECT COUNT(*)::int FROM story_cheers c WHERE c.story_id = ${stories.id})`,
    })
    .from(stories)
    .innerJoin(users, eq(users.id, stories.authorId))
    .leftJoin(circuits, eq(circuits.id, stories.circuitId))
    .leftJoin(vans, and(eq(vans.id, stories.vanId), isNull(vans.hiddenAt)))
    .where(and(...where))
    .orderBy(desc(stories.createdAt), desc(stories.id));
  return f.limit ? q.limit(f.limit) : q;
}

export async function getStory(id: number, userId?: number) {
  if (!Number.isInteger(id) || id <= 0) return null;
  const [s] = await db.select().from(stories).where(eq(stories.id, id));
  if (!s) return null;
  const [author] = await db.select().from(users).where(eq(users.id, s.authorId));
  const circuit = s.circuitId ? (await listCircuits(userId)).find((c) => c.id === s.circuitId) ?? null : null;
  const van = s.vanId ? (await listVans()).find((v) => v.id === s.vanId) ?? null : null;
  const [{ cheers, cheered }] = await db
    .select({
      cheers: sql<number>`COUNT(*)::int`,
      cheered: sql<boolean>`COALESCE(BOOL_OR(${storyCheers.userId} = ${userId ?? 0}), false)`,
    })
    .from(storyCheers)
    .where(eq(storyCheers.storyId, id));
  return { story: s, author, circuit, van, cheers, cheered };
}

/** Everything on a traveller's profile: progress on circuits, stories and badges. */
export async function travellerProfile(userId: number) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user || user.suspendedAt) return null;
  const [all, theirStories, [stats]] = await Promise.all([
    listCircuits(userId),
    listStories({ authorId: userId }),
    db
      .select({
        checkins: sql<number>`COUNT(*)::int`,
        states: sql<number>`COUNT(DISTINCT ${places.state})::int`,
      })
      .from(placeCheckins)
      .innerJoin(places, eq(places.id, placeCheckins.placeId))
      .where(eq(placeCheckins.userId, userId)),
  ]);
  const following = all.filter((c) => c.following);
  const badges: Badge[] = badgesFor({
    checkins: stats.checkins,
    states: stats.states,
    stories: theirStories.length,
    videoStories: theirStories.filter((s) => s.videoIds.length || /youtu\.?be/.test(s.body)).length,
    completed: following.filter((c) => c.completedAt),
    following: following.map((c) => ({ ...c, total: c.stopCount })),
  });
  return { user, following, stories: theirStories, badges, stats };
}

/** Re-check which of this user's followed circuits are now complete (after a check-in changes). */
export async function refreshCompletion(userId: number, circuitIds?: number[]) {
  const follows = await db
    .select({ id: circuitFollows.id, circuitId: circuitFollows.circuitId, completedAt: circuitFollows.completedAt })
    .from(circuitFollows)
    .where(and(eq(circuitFollows.userId, userId), circuitIds?.length ? inArray(circuitFollows.circuitId, circuitIds) : undefined));
  const newlyDone: number[] = [];
  for (const f of follows) {
    const [{ total, done }] = await db
      .select({
        total: sql<number>`COUNT(*)::int`,
        done: sql<number>`COUNT(${placeCheckins.id})::int`,
      })
      .from(circuitStops)
      .leftJoin(placeCheckins, and(eq(placeCheckins.placeId, circuitStops.placeId), eq(placeCheckins.userId, userId)))
      .where(eq(circuitStops.circuitId, f.circuitId));
    const complete = total > 0 && done === total;
    if (complete && !f.completedAt) {
      await db.update(circuitFollows).set({ completedAt: sql`now()` }).where(eq(circuitFollows.id, f.id));
      newlyDone.push(f.circuitId);
    } else if (!complete && f.completedAt) {
      await db.update(circuitFollows).set({ completedAt: null }).where(eq(circuitFollows.id, f.id));
    }
  }
  return newlyDone;
}
