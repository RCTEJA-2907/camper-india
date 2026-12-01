import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";

/** Choices for the story form. Vans the writer has booked (or hosts) come first. */
export async function storyFormChoices(userId: number) {
  const circuits = await db.select({ id: schema.circuits.id, title: schema.circuits.title }).from(schema.circuits).orderBy(asc(schema.circuits.id));
  const vans = await db
    .select({
      id: schema.vans.id,
      title: schema.vans.title,
      mine: sql<boolean>`(${schema.vans.hostId} = ${userId} OR EXISTS (SELECT 1 FROM bookings b WHERE b.van_id = ${schema.vans.id} AND b.renter_id = ${userId} AND b.status IN ('accepted','completed')))`,
    })
    .from(schema.vans)
    .orderBy(asc(schema.vans.title));
  return { circuits, vans };
}

export async function storyById(id: number) {
  return db.query.stories.findFirst({ where: eq(schema.stories.id, id) });
}
