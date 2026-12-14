"use server";

import path from "node:path";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, like, or } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { saveBuffer, uploadUrl } from "@/lib/storage";
import { normalizePhone } from "@/lib/phone";
import { youtubeId } from "@/lib/youtube";
import { BASE_VEHICLES, BUILDER_SERVICES, TIMELINES, instagramHandle, lakh, slugify, websiteUrl } from "@/lib/builders";
import { builderOf } from "@/lib/builder-queries";
import { authConfig } from "@/lib/auth/config";
import { flash } from "@/lib/flash";
import type { ActionResult } from "@/lib/flash-shared";

const { builders, builderMedia, builderEmbeds, quoteRequests, quoteMessages } = schema;

const str = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);
const int = (fd: FormData, k: string) => {
  const v = Math.round(Number(String(fd.get(k) ?? "").replace(/[,\s₹]/g, "")));
  return Number.isFinite(v) && v > 0 ? v : null;
};
const SERVICE_KEYS = new Set<string>(BUILDER_SERVICES.map((s) => s.key));
const VEHICLE_KEYS = new Set<string>(BASE_VEHICLES.map((v) => v.key));
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const MAX_PHOTOS = 24;

async function savePhoto(file: FormDataEntryValue): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = path.extname(file.name).toLowerCase();
  if (!IMAGE_EXT.has(ext) || file.size > 15 * 1024 * 1024) return null;
  const name = `build-${crypto.randomUUID()}${ext}`;
  await saveBuffer(name, Buffer.from(await file.arrayBuffer()));
  return uploadUrl(name);
}

async function freeSlug(base: string) {
  const taken = new Set(
    (await db.select({ slug: builders.slug }).from(builders).where(or(eq(builders.slug, base), like(builders.slug, `${base}-%`)))).map((r) => r.slug),
  );
  // Slugs that would clash with our own pages under /builders.
  for (const r of ["join", "new", "edit"]) taken.add(r);
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

// ---------- builder profile ----------

/** Create or update the signed-in person's workshop profile (from /builders/join and /workshop/profile). */
export async function saveBuilder(fd: FormData): Promise<ActionResult> {
  const user = await requireUser(undefined, "/builders/join");
  const existing = await builderOf(user.id);

  const name = str(fd, "name", 80);
  const city = str(fd, "city", 60);
  if (name.length < 2 || !city) return { error: "Add your workshop name and city." };
  const phoneRaw = str(fd, "phone", 30);
  const phone = phoneRaw ? normalizePhone(phoneRaw) : null;
  if (phoneRaw && !phone) return { error: "That mobile number doesn't look right. Try 98765 43210." };
  const services = fd.getAll("services").map(String).filter((k) => SERVICE_KEYS.has(k));
  if (!services.length && existing?.kind !== "rental") return { error: "Tick at least one thing you build." };
  const videoLines = str(fd, "videos").split(/[\n,\s]+/).filter(Boolean);
  const videoIds = [...new Set(videoLines.map(youtubeId))];
  if (videoIds.includes(null)) return { error: "One of the video links isn't a YouTube link we can read." };
  let priceFrom = int(fd, "price_from");
  let priceTo = int(fd, "price_to");
  if (priceFrom && priceTo && priceFrom > priceTo) [priceFrom, priceTo] = [priceTo, priceFrom];
  const since = int(fd, "since");

  const values = {
    name,
    tagline: str(fd, "tagline", 120),
    about: str(fd, "about", 6000),
    city,
    state: str(fd, "state", 60),
    services,
    baseVehicles: fd.getAll("vehicles").map(String).filter((k) => VEHICLE_KEYS.has(k)),
    priceFrom,
    priceTo,
    leadWeeks: Math.min(int(fd, "lead_weeks") ?? 0, 104) || null,
    buildsDone: Math.min(int(fd, "builds_done") ?? 0, 10000) || null,
    since: since && since >= 1950 && since <= new Date().getFullYear() ? since : null,
    phone,
    website: websiteUrl(str(fd, "website", 200)),
    instagram: instagramHandle(str(fd, "instagram", 200)),
    videoIds: (videoIds as string[]).slice(0, 6),
    updatedAt: new Date().toISOString(),
  };

  let builderId: number;
  let slug: string;
  if (existing) {
    await db.update(builders).set(values).where(eq(builders.id, existing.id));
    builderId = existing.id;
    slug = existing.slug;
  } else {
    slug = await freeSlug(slugify(name));
    [{ id: builderId }] = await db.insert(builders).values({ ...values, ownerId: user.id, slug }).returning({ id: builders.id });
  }

  // Embeds of their own posts that they untick stay out for good (removed_at, so the prefill never re-adds them).
  const dropEmbeds = fd.getAll("remove_embed").map(Number).filter(Number.isInteger);
  if (dropEmbeds.length)
    await db.update(builderEmbeds).set({ removedAt: new Date().toISOString() }).where(and(eq(builderEmbeds.builderId, builderId), inArray(builderEmbeds.id, dropEmbeds)));

  // Photos: remove the ticked ones, update captions, add new uploads at the end.
  const media = await db.select().from(builderMedia).where(eq(builderMedia.builderId, builderId));
  const remove = fd.getAll("remove").map(Number).filter((id) => media.some((m) => m.id === id));
  if (remove.length) await db.delete(builderMedia).where(and(eq(builderMedia.builderId, builderId), inArray(builderMedia.id, remove)));
  const kept = media.filter((m) => !remove.includes(m.id)).sort((a, b) => a.sort - b.sort);
  const cover = Number(fd.get("cover"));
  kept.sort((a, b) => (a.id === cover ? -1 : b.id === cover ? 1 : 0));
  for (const [i, m] of kept.entries()) {
    const caption = fd.has(`caption_${m.id}`) ? str(fd, `caption_${m.id}`, 80) : m.caption;
    if (caption !== m.caption || i !== m.sort) await db.update(builderMedia).set({ caption, sort: i }).where(eq(builderMedia.id, m.id));
  }
  const room = MAX_PHOTOS - kept.length;
  const added: (typeof builderMedia.$inferInsert)[] = [];
  for (const f of fd.getAll("photos").slice(0, Math.max(0, room))) {
    const url = await savePhoto(f);
    if (url) added.push({ builderId, url, sort: kept.length + added.length });
  }
  if (added.length) await db.insert(builderMedia).values(added);
  const skipped = fd.getAll("photos").filter((f) => typeof f !== "string" && f.size > 0).length - added.length;

  revalidatePath("/builders");
  revalidatePath(`/builders/${slug}`);
  revalidatePath("/workshop");
  // Land on the public page, so they see exactly what customers see.
  const publicUrl = `${new URL(authConfig.appUrl).host}/b/${slug}`;
  const note = skipped > 0 ? ` ${skipped} photo${skipped > 1 ? "s were" : " was"} skipped (only JPG, PNG, WebP or GIF up to 15 MB, ${MAX_PHOTOS} in all).` : "";
  if (existing) await flash("Workshop profile saved", { detail: `This is your public page.${note}`, href: "/workshop", cta: "Back to your dashboard" });
  else await flash("Your workshop is live on Camper India!", { detail: `Share ${publicUrl} on Instagram and WhatsApp so people can request quotes.${note}`, href: "/workshop", cta: "Go to your dashboard" });
  redirect(`/builders/${slug}`);
}

// ---------- quote requests ----------

/** Someone asks a builder for a quote. Opens the quote's page, where the two can talk. */
export async function requestQuote(fd: FormData): Promise<ActionResult> {
  const slug = str(fd, "slug", 80);
  const user = await requireUser(undefined, `/builders/${slug}/quote`);
  const b = await db.query.builders.findFirst({ where: eq(builders.slug, slug) });
  if (!b || b.hiddenAt) redirect("/builders");
  if (b.ownerId === user.id || !b.ownerId) redirect(`/builders/${slug}`);

  // One open request per builder: send them to the conversation they already have.
  const open = await db.query.quoteRequests.findFirst({
    where: and(eq(quoteRequests.builderId, b.id), eq(quoteRequests.requesterId, user.id), inArray(quoteRequests.status, ["new", "quoted"])),
  });
  if (open) {
    await flash(`You already have an open request with ${b.name}`, { kind: "info", detail: "Carry on the conversation here." });
    redirect(`/quotes/${open.id}`);
  }

  const baseVehicle = str(fd, "base_vehicle");
  if (!VEHICLE_KEYS.has(baseVehicle)) return { error: "Pick the vehicle you want built on." };
  const details = str(fd, "details", 4000);
  if (details.length < 20) return { error: "Tell the builder a bit more about your plan (a couple of sentences)." };
  const phoneRaw = str(fd, "phone", 30);
  const contactPhone = phoneRaw ? normalizePhone(phoneRaw) : user.phone ?? null;
  if (phoneRaw && !contactPhone) return { error: "That mobile number doesn't look right. Try 98765 43210." };
  const timeline = str(fd, "timeline");
  const sleeps = int(fd, "sleeps");
  const likeId = int(fd, "van_id");
  const like = likeId ? await db.query.vans.findFirst({ where: and(eq(schema.vans.id, likeId), eq(schema.vans.builderId, b.id)) }) : null;

  const now = new Date().toISOString();
  const [q] = await db.insert(quoteRequests).values({
    builderId: b.id,
    requesterId: user.id,
    baseVehicle,
    ownsVehicle: fd.get("owns_vehicle") === "yes",
    services: fd.getAll("services").map(String).filter((k) => SERVICE_KEYS.has(k)),
    sleeps: sleeps && sleeps <= 12 ? sleeps : null,
    budget: int(fd, "budget"),
    timeline: TIMELINES.some((t) => t.key === timeline) ? timeline : "exploring",
    city: str(fd, "city", 60) || user.city || "",
    details,
    contactPhone,
    vanId: like?.id ?? null,
    requesterSeenAt: now,
    createdAt: now,
    updatedAt: now,
  }).returning({ id: quoteRequests.id });
  revalidatePath("/workshop");
  await flash(`Quote request sent to ${b.name}`, { detail: "They'll reply here with questions or a price. Ask a couple more builders to compare." });
  redirect(`/quotes/${q.id}`);
}

async function quoteForUser(id: number, userId: number) {
  const [row] = await db
    .select({ q: quoteRequests, ownerId: builders.ownerId })
    .from(quoteRequests)
    .innerJoin(builders, eq(builders.id, quoteRequests.builderId))
    .where(eq(quoteRequests.id, id));
  if (!row || (row.q.requesterId !== userId && row.ownerId !== userId)) redirect("/quotes");
  return { ...row.q, isBuilder: row.ownerId === userId };
}

/** A message on a quote. The builder can attach a price and build time, which makes it a quote. */
export async function sendQuoteMessage(fd: FormData) {
  const user = await requireUser();
  const q = await quoteForUser(Number(fd.get("quoteId")), user.id);
  const body = str(fd, "body", 4000);
  const amount = q.isBuilder ? int(fd, "amount") : null;
  const weeks = amount ? Math.min(int(fd, "weeks") ?? 0, 104) || null : null;
  if (!body && !amount) redirect(`/quotes/${q.id}`);
  if (["accepted", "declined", "closed"].includes(q.status) && amount) redirect(`/quotes/${q.id}`);

  const now = new Date().toISOString();
  await db.insert(quoteMessages).values({ quoteId: q.id, senderId: user.id, body, amount, weeks, createdAt: now });
  await db.update(quoteRequests).set({
    updatedAt: now,
    ...(q.isBuilder ? { builderSeenAt: now } : { requesterSeenAt: now }),
    ...(amount ? { status: "quoted" as const, quotedAmount: amount, quotedWeeks: weeks } : {}),
  }).where(eq(quoteRequests.id, q.id));
  revalidatePath(`/quotes/${q.id}`);
  if (amount) await flash(`Quote of ${lakh(amount)} sent`, { detail: "They can accept or decline it from this conversation." });
  redirect(`/quotes/${q.id}#latest`);
}

/** Requester accepts or declines the latest quote; either side can close the request. */
export async function respondToQuote(fd: FormData) {
  const user = await requireUser();
  const q = await quoteForUser(Number(fd.get("quoteId")), user.id);
  const decision = str(fd, "decision");
  const now = new Date().toISOString();
  let status: "accepted" | "declined" | "closed" | null = null;
  let note = "";
  if (!q.isBuilder && q.status === "quoted" && (decision === "accept" || decision === "decline")) {
    status = decision === "accept" ? "accepted" : "declined";
    note = decision === "accept"
      ? `Accepted the quote of ${lakh(q.quotedAmount ?? 0)}. Let's talk next steps!`
      : "Thanks, but I'm going to pass on this quote.";
  } else if (decision === "close" && (q.status === "new" || q.status === "quoted")) {
    status = "closed";
    note = q.isBuilder ? "Closed this request: we can't take this build on right now." : "Closed this request.";
  }
  if (!status) redirect(`/quotes/${q.id}`);
  await db.insert(quoteMessages).values({ quoteId: q.id, senderId: user.id, body: note, createdAt: now });
  await db.update(quoteRequests).set({
    status, updatedAt: now, ...(q.isBuilder ? { builderSeenAt: now } : { requesterSeenAt: now }),
  }).where(eq(quoteRequests.id, q.id));
  revalidatePath(`/quotes/${q.id}`);
  revalidatePath("/workshop");
  await flash(
    status === "accepted" ? "Quote accepted" : status === "declined" ? "Quote declined" : "Request closed",
    status === "accepted" ? { detail: "Talk to the builder directly to plan the build and the deposit." } : {},
  );
  redirect(`/quotes/${q.id}#latest`);
}
