"use server";

import path from "node:path";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { saveBuffer, uploadUrl } from "@/lib/storage";
import { requireUser } from "@/lib/auth";
import { refreshCompletion } from "@/lib/community";
import { youtubeId } from "@/lib/youtube";
import { flash } from "@/lib/flash";
import type { ActionResult } from "@/lib/flash-shared";

const { circuits, circuitStops, circuitFollows, placeCheckins, stories, storyCheers, vans } = schema;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const int = (fd: FormData, k: string) => {
  const v = Number(fd.get(k));
  return Number.isInteger(v) && v > 0 ? v : null;
};

// ---------- circuits ----------

async function circuitBySlug(slug: string) {
  const c = await db.query.circuits.findFirst({ where: eq(circuits.slug, slug) });
  if (!c) redirect("/circuits");
  return c;
}

export async function followCircuit(fd: FormData) {
  const user = await requireUser();
  const c = await circuitBySlug(str(fd, "slug"));
  await db.insert(circuitFollows).values({ userId: user.id, circuitId: c.id }).onConflictDoNothing();
  // Places already visited on other circuits count here too.
  const done = await refreshCompletion(user.id, [c.id]);
  revalidatePath(`/circuits/${c.slug}`);
  if (!done.length) await flash(`You're following ${c.title}`, { detail: "Tick each stop as you visit it to earn the badge." });
  redirect(`/circuits/${c.slug}${done.length ? "?completed=1" : ""}#stops`);
}

export async function unfollowCircuit(fd: FormData) {
  const user = await requireUser();
  const c = await circuitBySlug(str(fd, "slug"));
  await db.delete(circuitFollows).where(and(eq(circuitFollows.userId, user.id), eq(circuitFollows.circuitId, c.id)));
  revalidatePath(`/circuits/${c.slug}`);
  await flash(`Stopped following ${c.title}`, { kind: "info", detail: "Your check-ins are kept." });
  redirect(`/circuits/${c.slug}`);
}

/** Tick or untick "I've been here" for one stop. Ticking also starts following the circuit. */
export async function toggleCheckin(fd: FormData) {
  const user = await requireUser();
  const c = await circuitBySlug(str(fd, "slug"));
  const placeId = int(fd, "placeId");
  const stop = placeId && (await db.query.circuitStops.findFirst({ where: and(eq(circuitStops.circuitId, c.id), eq(circuitStops.placeId, placeId)) }));
  if (!stop) redirect(`/circuits/${c.slug}`);

  const existing = await db.query.placeCheckins.findFirst({ where: and(eq(placeCheckins.userId, user.id), eq(placeCheckins.placeId, stop.placeId)) });
  if (existing) await db.delete(placeCheckins).where(eq(placeCheckins.id, existing.id));
  else {
    await db.insert(placeCheckins).values({ userId: user.id, placeId: stop.placeId }).onConflictDoNothing();
    await db.insert(circuitFollows).values({ userId: user.id, circuitId: c.id }).onConflictDoNothing();
  }
  const shared = await db.select({ id: circuitStops.circuitId }).from(circuitStops).where(eq(circuitStops.placeId, stop.placeId));
  const done = await refreshCompletion(user.id, shared.map((s) => s.id));
  revalidatePath(`/circuits/${c.slug}`);
  revalidatePath(`/travellers/${user.id}`);
  const place = await db.query.places.findFirst({ where: eq(schema.places.id, stop.placeId), columns: { name: true } });
  if (!done.includes(c.id)) await flash(existing ? `Check-in at ${place?.name ?? "this stop"} removed` : `Checked in at ${place?.name ?? "this stop"}`, existing ? { kind: "info" } : {});
  redirect(`/circuits/${c.slug}${done.includes(c.id) ? "?completed=1" : ""}#stop-${stop.placeId}`);
}

// ---------- stories ----------

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);

async function saveCover(file: FormDataEntryValue | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = path.extname(file.name).toLowerCase();
  if (!IMAGE_EXT.has(ext) || file.size > 15 * 1024 * 1024) return null;
  const name = `story-${crypto.randomUUID()}${ext}`;
  await saveBuffer(name, Buffer.from(await file.arrayBuffer()));
  return uploadUrl(name);
}

function excerptOf(body: string) {
  const firstPara = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .find((p) => p && !p.startsWith("## ") && !/^https?:\/\/\S+$/.test(p));
  if (!firstPara) return "";
  return firstPara.length > 180 ? firstPara.slice(0, 177).replace(/\s+\S*$/, "") + "…" : firstPara;
}

export async function saveStory(fd: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const storyId = int(fd, "storyId");
  const existing = storyId ? await db.query.stories.findFirst({ where: eq(stories.id, storyId) }) : null;
  if (storyId && (!existing || existing.authorId !== user.id)) redirect("/stories");

  const title = str(fd, "title").slice(0, 120);
  const body = str(fd, "body").slice(0, 40_000);
  if (title.length < 4 || body.length < 40) return { error: "Give your story a title and at least a couple of sentences." };

  const videoLines = str(fd, "videos").split(/[\n,]+/).map((l) => l.trim()).filter(Boolean);
  const videoIds = [...new Set(videoLines.map(youtubeId))];
  if (videoIds.includes(null)) return { error: "One of the video links isn't a YouTube link we can embed. Use youtube.com/watch?v=… or youtu.be/… links." };

  const circuitId = int(fd, "circuitId");
  const vanId = int(fd, "vanId");
  if (circuitId && !(await db.query.circuits.findFirst({ where: eq(circuits.id, circuitId) }))) return { error: "That circuit doesn't exist any more." };
  if (vanId && !(await db.query.vans.findFirst({ where: eq(vans.id, vanId) }))) return { error: "That van doesn't exist any more." };
  const tripDays = int(fd, "tripDays");
  const tripMonth = /^\d{4}-\d{2}$/.test(str(fd, "tripMonth")) ? str(fd, "tripMonth") : null;
  const cover = (await saveCover(fd.get("cover"))) ?? (fd.get("removeCover") ? null : existing?.coverUrl ?? null);

  const values = {
    title, body, excerpt: excerptOf(body), coverUrl: cover, videoIds: videoIds as string[],
    circuitId, vanId, tripDays: tripDays && tripDays <= 365 ? tripDays : null, tripMonth,
  };
  let id = storyId;
  if (existing) await db.update(stories).set({ ...values, updatedAt: new Date().toISOString() }).where(eq(stories.id, existing.id));
  else id = (await db.insert(stories).values({ ...values, authorId: user.id }).returning({ id: stories.id }))[0].id;

  revalidatePath("/stories");
  revalidatePath(`/stories/${id}`);
  revalidatePath(`/travellers/${user.id}`);
  if (existing) await flash("Story saved");
  else await flash("Your story is published!", { detail: "Share it with the people you travelled with." });
  redirect(`/stories/${id}`);
}

export async function deleteStory(fd: FormData) {
  const user = await requireUser();
  const id = int(fd, "storyId");
  if (id) await db.delete(stories).where(and(eq(stories.id, id), eq(stories.authorId, user.id)));
  revalidatePath("/stories");
  await flash("Story deleted", { kind: "info" });
  redirect(`/travellers/${user.id}`);
}

export async function toggleCheer(fd: FormData) {
  const user = await requireUser();
  const id = int(fd, "storyId");
  if (!id) redirect("/stories");
  const removed = await db.delete(storyCheers).where(and(eq(storyCheers.storyId, id), eq(storyCheers.userId, user.id))).returning();
  if (!removed.length) await db.insert(storyCheers).values({ storyId: id, userId: user.id }).onConflictDoNothing();
  revalidatePath(`/stories/${id}`);
  redirect(`/stories/${id}#cheers`);
}
