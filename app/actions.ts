"use server";

import path from "node:path";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gt, inArray, lt, ne, or, sql } from "drizzle-orm";
import { db, schema, type Tx } from "@/lib/db";
import { exists as storageExists, saveBuffer, uploadUrl } from "@/lib/storage";
import { clearSession, requireUser, setSession, requireHost } from "@/lib/auth";
import { landingFor } from "@/lib/auth/session";
import { authConfig } from "@/lib/auth/config";
import { flash } from "@/lib/flash";
import { FACILITY_BY_KEY } from "@/lib/facilities";
import { isSection } from "@/lib/sections";
import { estimateTrip } from "@/lib/pricing";
import { detectPlatform } from "@/lib/ai-listing";
import { agreedPrice } from "@/lib/queries";
import { bookingProblem } from "@/lib/availability";
import { allowedActions, type BookingAction } from "@/lib/bookings";
import { addDays, daysBetween } from "@/lib/dates";
import type { BookingStatus, VanType } from "@/lib/types";

const { users, vans, vanMedia, bookings, bookingEvents, vanBlocks, reviews, conversations, messages } = schema;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const num = (fd: FormData, k: string) => {
  const v = Number(fd.get(k));
  return Number.isFinite(v) ? v : 0;
};

// ---------- auth ----------
// Google and WhatsApp sign-in live in app/login/actions.ts.

/** One-click demo accounts. Only when DEMO_LOGIN is on (default in development). */
export async function loginAs(fd: FormData) {
  if (!authConfig.demoLogin) redirect("/login");
  const u = await db.query.users.findFirst({ where: eq(users.id, num(fd, "userId")) });
  if (!u) redirect("/login");
  await setSession(u.id, "demo");
  await flash(`Signed in as ${u.name}`);
  redirect(await landingFor(u));
}

export async function logout() {
  await clearSession();
  await flash("You're logged out", { kind: "info", detail: "See you on the road." });
  redirect("/");
}

// ---------- host: listings ----------

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);
const VIDEO_EXT = new Set([".mp4", ".webm", ".mov", ".m4v"]);

async function saveUpload(file: File): Promise<{ kind: "image" | "video"; url: string } | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = path.extname(file.name).toLowerCase();
  const kind = IMAGE_EXT.has(ext) ? "image" : VIDEO_EXT.has(ext) ? "video" : null;
  if (!kind) return null;
  const name = crypto.randomUUID() + ext;
  await saveBuffer(name, Buffer.from(await file.arrayBuffer()));
  return { kind, url: uploadUrl(name) };
}

export async function createVan(fd: FormData) {
  const host = await requireHost();
  const sourceVideo = str(fd, "source_video_url") || null;
  // Who built it: a builder's own workshop, or (for hosts) any builder they credit.
  const mine = await db.query.builders.findFirst({ where: eq(schema.builders.ownerId, host.id) });
  const creditId = num(fd, "builder_id");
  const credited = creditId && (creditId === mine?.id || (await db.query.builders.findFirst({ where: eq(schema.builders.id, creditId) }))) ? creditId : null;
  // Only builders can add a showcase-only van; everything a host lists is for rent.
  const forRent = !mine || str(fd, "for_rent") !== "no";
  let aiDraft: unknown = null;
  try { aiDraft = JSON.parse(str(fd, "ai_draft") || "null"); } catch { /* ignore */ }

  const [van] = await db.insert(vans).values({
    hostId: host.id,
    title: str(fd, "title") || "Untitled campervan",
    description: str(fd, "description"),
    city: str(fd, "city"),
    state: str(fd, "state"),
    type: (str(fd, "type") || "campervan") as VanType,
    make: str(fd, "make"),
    model: str(fd, "model"),
    year: num(fd, "year") || null,
    fuel: str(fd, "fuel") || "diesel",
    transmission: str(fd, "transmission") || "manual",
    seats: num(fd, "seats") || 4,
    sleeps: num(fd, "sleeps") || 2,
    lengthM: num(fd, "length_m") || null,
    mileageKmpl: num(fd, "mileage_kmpl") || null,
    facilities: fd.getAll("facilities").map(String).filter((k) => FACILITY_BY_KEY[k]),
    rules: str(fd, "rules"),
    pricePerDay: forRent ? num(fd, "price_per_day") : 0,
    kmPerDay: forRent ? num(fd, "km_per_day") : 0,
    extraKmRate: forRent ? num(fd, "extra_km_rate") : 0,
    deposit: forRent ? num(fd, "deposit") : 0,
    minDays: Math.max(1, num(fd, "min_days") || 1),
    sourceVideoUrl: sourceVideo,
    aiDraft,
    builderId: credited,
    forRent,
  }).returning();

  // Photos first (the first one is the cover), then videos, then the YouTube/Instagram embed.
  const files: { kind: "image" | "video"; url: string; section?: string | null; caption?: string }[] = [];
  const ownSection = isSection(str(fd, "media_section")) ? str(fd, "media_section") : null;
  let uploaded = 0;
  for (const f of fd.getAll("media")) {
    const saved = await saveUpload(f as File);
    if (saved) { files.push({ ...saved, section: saved.kind === "image" ? ownSection : null }); uploaded++; }
  }
  // Frames the host kept from the AI builder (with section + caption), and the tour video they uploaded to it.
  // Both already sit in data/uploads; accept only names the builder produces.
  for (const raw of fd.getAll("ai_photos").map(String)) {
    let p: { name?: unknown; section?: unknown; caption?: unknown };
    try { p = JSON.parse(raw); } catch { continue; }
    const name = String(p.name ?? "");
    if (!/^frame-[\w-]+\.jpg$/.test(name) || !(await storageExists(name))) continue;
    files.push({ kind: "image", url: uploadUrl(name), section: isSection(p.section) ? p.section : null, caption: String(p.caption ?? "").trim().slice(0, 80) });
  }
  const tour = str(fd, "ai_video");
  if (/^tour-[\w-]+\.(mp4|mov|m4v|webm)$/i.test(tour) && (await storageExists(tour))) files.push({ kind: "video", url: uploadUrl(tour), section: null, caption: "Video tour" });

  const media: (typeof vanMedia.$inferInsert)[] = [...files.filter((m) => m.kind === "image"), ...files.filter((m) => m.kind === "video")]
    .map((m, i) => ({ vanId: van.id, kind: m.kind, url: m.url, sort: i, section: m.section ?? null, caption: m.caption ?? "" }));
  const embed = sourceVideo ? detectPlatform(sourceVideo).embedUrl : null;
  if (embed) media.push({ vanId: van.id, kind: "embed", url: embed, sort: media.length });
  if (media.length) await db.insert(vanMedia).values(media);

  revalidatePath("/");
  revalidatePath("/host");
  if (credited) revalidatePath("/builders");
  const skipped = fd.getAll("media").filter((f) => typeof f !== "string" && f.size > 0).length - uploaded;
  await flash(forRent ? "Your van is live!" : "Your build is on your workshop page!", {
    detail: (forRent ? "This is how renters see it." : "This is how visitors see it.")
      + (skipped > 0 ? ` ${skipped} file${skipped > 1 ? "s" : ""} couldn't be added (use JPG, PNG, WebP, MP4 or MOV).` : ""),
    href: `/host/vans/${van.id}/photos`,
    cta: "Sort photos into sections",
  });
  redirect(`/vans/${van.id}`);
}

async function ownVan(vanId: number, hostId: number) {
  const van = await db.query.vans.findFirst({ where: and(eq(vans.id, vanId), eq(vans.hostId, hostId)) });
  if (!van) throw new Error("Van not found");
  return van;
}

// ---------- host: photos by section ----------

/** Save section, caption, cover and removals for a van's photos (from /host/vans/:id/photos). */
export async function updatePhotos(fd: FormData) {
  const host = await requireHost();
  const van = await ownVan(num(fd, "vanId"), host.id);
  const media = await db.select().from(vanMedia).where(eq(vanMedia.vanId, van.id));
  const cover = num(fd, "cover");
  const remove = new Set(fd.getAll("remove").map(Number));
  // Cover first, then the rest in their current order.
  const kept = media.filter((m) => !remove.has(m.id)).sort((a, b) => (a.id === cover ? -1 : b.id === cover ? 1 : a.sort - b.sort));
  await db.transaction(async (tx) => {
    if (remove.size) await tx.delete(vanMedia).where(and(eq(vanMedia.vanId, van.id), inArray(vanMedia.id, [...remove])));
    for (const [i, m] of kept.entries()) {
      const section = str(fd, `section_${m.id}`);
      await tx.update(vanMedia).set({
        sort: i,
        section: m.kind === "image" && isSection(section) ? section : null,
        caption: fd.has(`caption_${m.id}`) ? str(fd, `caption_${m.id}`).slice(0, 80) : m.caption,
      }).where(eq(vanMedia.id, m.id));
    }
  });
  revalidatePath(`/vans/${van.id}`);
  await flash(remove.size ? `Photos saved, ${remove.size} removed` : "Photos saved");
  redirect(`/host/vans/${van.id}/photos`);
}

/** Upload more photos straight into one section. */
export async function addPhotos(fd: FormData) {
  const host = await requireHost();
  const van = await ownVan(num(fd, "vanId"), host.id);
  const section = isSection(str(fd, "section")) ? str(fd, "section") : null;
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${vanMedia.sort}), -1)` }).from(vanMedia).where(eq(vanMedia.vanId, van.id));
  const rows: (typeof vanMedia.$inferInsert)[] = [];
  for (const f of fd.getAll("photos")) {
    const saved = await saveUpload(f as File);
    if (saved) rows.push({ vanId: van.id, kind: saved.kind, url: saved.url, sort: Number(max) + 1 + rows.length, section: saved.kind === "image" ? section : null, caption: str(fd, "caption").slice(0, 80) });
  }
  if (rows.length) await db.insert(vanMedia).values(rows);
  revalidatePath(`/vans/${van.id}`);
  const tried = fd.getAll("photos").filter((f) => typeof f !== "string" && f.size > 0).length;
  if (!rows.length) await flash("No photos were added", { kind: "error", detail: "Use JPG, PNG, WebP or GIF photos, or MP4 / MOV videos." });
  else await flash(`Added ${rows.length} photo${rows.length > 1 ? "s" : ""}`, tried > rows.length ? { detail: `${tried - rows.length} file${tried - rows.length > 1 ? "s were" : " was"} skipped: use JPG, PNG, WebP, GIF, MP4 or MOV.` } : {});
  redirect(`/host/vans/${van.id}/photos`);
}

// ---------- host: availability ----------

export type FormState = { error?: string; ok?: string } | undefined;

/** Block days on the calendar. `end` is the last blocked day (inclusive), as the host picks it. */
export async function blockDates(_: FormState, fd: FormData): Promise<FormState> {
  const host = await requireHost();
  const van = await ownVan(num(fd, "vanId"), host.id);
  const start = str(fd, "start");
  const end = addDays(str(fd, "end") || start, 1);
  if (!start || end <= start) return { error: "Pick the days to block." };
  const clash = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(eq(bookings.vanId, van.id), inArray(bookings.status, ["accepted"]), lt(bookings.startDate, end), gt(bookings.endDate, start)))
    .limit(1);
  if (clash.length) return { error: "There's a confirmed booking on those days. Cancel it first if you need the van." };
  await db.insert(vanBlocks).values({ vanId: van.id, startDate: start, endDate: end, note: str(fd, "note") });
  revalidatePath(`/host/vans/${van.id}/calendar`);
  revalidatePath(`/vans/${van.id}`);
  return { ok: "Dates blocked." };
}

export async function unblockDates(fd: FormData) {
  const host = await requireHost();
  const van = await ownVan(num(fd, "vanId"), host.id);
  await db.delete(vanBlocks).where(and(eq(vanBlocks.id, num(fd, "blockId")), eq(vanBlocks.vanId, van.id)));
  revalidatePath(`/host/vans/${van.id}/calendar`);
  revalidatePath(`/vans/${van.id}`);
  await flash("Dates unblocked", { detail: "Renters can book those days again." });
}

export async function updateBookingRules(fd: FormData) {
  const host = await requireHost();
  const van = await ownVan(num(fd, "vanId"), host.id);
  const minDays = Math.max(1, Math.min(60, num(fd, "min_days") || 1));
  await db.update(vans).set({ minDays }).where(eq(vans.id, van.id));
  revalidatePath(`/host/vans/${van.id}/calendar`);
  revalidatePath(`/vans/${van.id}`);
  await flash(`Minimum trip set to ${minDays} day${minDays > 1 ? "s" : ""}`);
}

// ---------- bookings ----------

export async function requestBooking(_: FormState, fd: FormData): Promise<FormState> {
  const renter = await requireUser("renter");
  const van = await db.query.vans.findFirst({ where: eq(vans.id, num(fd, "vanId")) });
  if (!van || van.hiddenAt) return { error: "This van isn't available any more." };
  const start = str(fd, "start_date");
  const end = str(fd, "end_date");
  const problem = await bookingProblem(van, start, end);
  if (problem) return { error: problem };
  const guests = Math.max(1, num(fd, "guests"));
  if (guests > van.seats) return { error: `This van seats ${van.seats} while driving.` };

  const dup = await db.query.bookings.findFirst({
    where: and(eq(bookings.vanId, van.id), eq(bookings.renterId, renter.id), eq(bookings.status, "requested"),
      lt(bookings.startDate, end), gt(bookings.endDate, start)),
  });
  if (dup) return { error: "You already have a request for these dates." };

  const estKm = Math.max(0, num(fd, "est_km"));
  const rates = { pricePerDay: await agreedPrice(van, renter.id), kmPerDay: van.kmPerDay, extraKmRate: van.extraKmRate };
  const est = estimateTrip(rates, daysBetween(start, end), estKm);
  const id = await db.transaction(async (tx) => {
    const [b] = await tx.insert(bookings).values({
      vanId: van.id, renterId: renter.id, startDate: start, endDate: end, guests, estKm, ...rates, quotedTotal: est.total,
    }).returning({ id: bookings.id });
    await tx.insert(bookingEvents).values({ bookingId: b.id, actorId: renter.id, status: "requested", note: str(fd, "note") });
    return b.id;
  });
  revalidatePath("/trips");
  revalidatePath("/host");
  revalidatePath("/host/bookings");
  const host = await db.query.users.findFirst({ where: eq(users.id, van.hostId), columns: { name: true } });
  await flash(`Request sent to ${host?.name ?? "the host"}`, { detail: "Nothing is charged yet. You'll see their answer on this page and in My trips." });
  redirect(`/bookings/${id}`);
}

async function logEvent(tx: Tx, bookingId: number, actorId: number | null, status: BookingStatus, note = "") {
  await tx.insert(bookingEvents).values({ bookingId, actorId, status, note });
}

/** One entry point for every status change, so the rules in lib/bookings.ts are always enforced. */
export async function updateBooking(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const action = str(fd, "action") as BookingAction;
  const note = str(fd, "note");
  const [row] = await db
    .select({ b: bookings, van: vans, reviewed: sql<boolean>`EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = ${bookings.id})` })
    .from(bookings)
    .innerJoin(vans, eq(vans.id, bookings.vanId))
    .where(eq(bookings.id, num(fd, "bookingId")));
  if (!row) return { error: "Booking not found." };
  const { b, van } = row;
  if (!allowedActions(b, { userId: user.id, hostId: van.hostId, reviewed: row.reviewed }).includes(action)) {
    return { error: "That isn't possible for this booking any more. Refresh the page." };
  }

  try {
    await db.transaction(async (tx) => {
      const set = (status: BookingStatus, extra: Partial<typeof bookings.$inferInsert> = {}) =>
        tx.update(bookings).set({ status, updatedAt: sql`now()`, ...extra }).where(eq(bookings.id, b.id));

      if (action === "accept") {
        const problem = await bookingProblem(van, b.startDate, b.endDate, { tx, ignoreBookingId: b.id });
        if (problem) throw new UserError(problem);
        await set("accepted"); // the bookings_no_overlap constraint is the final guard against races
        await logEvent(tx, b.id, user.id, "accepted", note);
        // Other requests for the same days can't happen any more.
        const losers = await tx
          .update(bookings)
          .set({ status: "declined", updatedAt: sql`now()` })
          .where(and(eq(bookings.vanId, van.id), eq(bookings.status, "requested"), ne(bookings.id, b.id),
            lt(bookings.startDate, b.endDate), gt(bookings.endDate, b.startDate)))
          .returning({ id: bookings.id });
        for (const l of losers) await logEvent(tx, l.id, null, "declined", "Those dates were booked by another traveller.");
      } else if (action === "decline") {
        await set("declined");
        await logEvent(tx, b.id, user.id, "declined", note);
      } else if (action === "cancel") {
        await set("cancelled");
        await logEvent(tx, b.id, user.id, "cancelled", note || (user.id === b.renterId ? "Cancelled by renter" : "Cancelled by host"));
      } else if (action === "complete") {
        const actualKm = Math.max(0, num(fd, "actual_km"));
        if (!fd.get("actual_km")) throw new UserError("Enter the kilometres driven.");
        const days = daysBetween(b.startDate, b.endDate);
        const final = estimateTrip(b, days, actualKm).total;
        await set("completed", { actualKm, finalTotal: final });
        await logEvent(tx, b.id, user.id, "completed", note || `${actualKm} km driven`);
      } else if (action === "review") {
        await tx.insert(reviews).values({
          vanId: van.id, userId: user.id, bookingId: b.id,
          rating: Math.min(5, Math.max(1, num(fd, "rating") || 5)), comment: note,
        });
      }
    });
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    if ((e as { code?: string }).code === "23P01" || (e as { cause?: { code?: string } }).cause?.code === "23P01") {
      return { error: "Another booking was just confirmed for these dates." };
    }
    throw e;
  }

  revalidatePath(`/bookings/${b.id}`);
  revalidatePath("/host");
  revalidatePath("/host/bookings");
  revalidatePath("/trips");
  revalidatePath(`/vans/${van.id}`);
  const done: Record<BookingAction, string> = {
    accept: "Booking accepted. The dates are now blocked for everyone else.",
    decline: "Booking declined.",
    cancel: "Booking cancelled.",
    complete: "Trip marked as completed. The final total is below.",
    review: "Thanks for the review!",
  };
  return { ok: done[action] ?? "Booking updated." };
}

class UserError extends Error {}

// ---------- messaging & bargaining ----------

async function findOrCreateConversation(vanId: number, renterId: number, hostId: number) {
  await db.insert(conversations).values({ vanId, renterId, hostId }).onConflictDoNothing();
  const c = await db.query.conversations.findFirst({ where: and(eq(conversations.vanId, vanId), eq(conversations.renterId, renterId)) });
  return c!;
}

export async function startConversation(fd: FormData) {
  const renter = await requireUser("renter");
  const van = await db.query.vans.findFirst({ where: eq(vans.id, num(fd, "vanId")) });
  if (!van || van.hiddenAt) redirect("/");
  const c = await findOrCreateConversation(van.id, renter.id, van.hostId);
  redirect(`/messages/${c.id}`);
}

/** Open the chat about a booking (works for either side). */
export async function openBookingChat(fd: FormData) {
  const user = await requireUser();
  const [row] = await db
    .select({ b: bookings, hostId: vans.hostId })
    .from(bookings)
    .innerJoin(vans, eq(vans.id, bookings.vanId))
    .where(and(eq(bookings.id, num(fd, "bookingId")), or(eq(bookings.renterId, user.id), eq(vans.hostId, user.id))));
  if (!row) redirect("/");
  const c = await findOrCreateConversation(row.b.vanId, row.b.renterId, row.hostId);
  redirect(`/messages/${c.id}`);
}

async function conversationFor(userId: number, conversationId: number) {
  return db.query.conversations.findFirst({
    where: and(eq(conversations.id, conversationId), or(eq(conversations.renterId, userId), eq(conversations.hostId, userId))),
  });
}

export async function sendMessage(fd: FormData) {
  const user = await requireUser();
  const c = await conversationFor(user.id, num(fd, "conversationId"));
  if (!c) return;
  const body = str(fd, "body");
  const offer = num(fd, "offer") || null;
  if (!body && !offer) return;
  await db.transaction(async (tx) => {
    if (offer) {
      // A new offer replaces any older pending one in this chat.
      await tx.update(messages).set({ offerStatus: "declined" })
        .where(and(eq(messages.conversationId, c.id), eq(messages.offerStatus, "pending")));
    }
    await tx.insert(messages).values({
      conversationId: c.id, senderId: user.id, body, offerPricePerDay: offer, offerStatus: offer ? "pending" : null,
    });
  });
  revalidatePath(`/messages/${c.id}`);
  if (offer) await flash(`Offer of ₹${offer.toLocaleString("en-IN")}/day sent`, { detail: "You'll see here when they accept or decline it." });
}

export async function respondToOffer(fd: FormData) {
  const user = await requireUser();
  const m = await db.query.messages.findFirst({ where: eq(messages.id, num(fd, "messageId")) });
  if (!m || m.offerStatus !== "pending" || m.senderId === user.id) return;
  const c = await conversationFor(user.id, m.conversationId);
  if (!c) return;
  const accept = str(fd, "decision") === "accept";
  await db.transaction(async (tx) => {
    await tx.update(messages).set({ offerStatus: accept ? "accepted" : "declined" }).where(eq(messages.id, m.id));
    await tx.insert(messages).values({
      conversationId: c.id,
      senderId: user.id,
      body: accept
        ? `Deal! ₹${m.offerPricePerDay!.toLocaleString("en-IN")}/day is accepted. Book from the van page and this price applies.`
        : "Sorry, I can't do that price.",
    });
  });
  revalidatePath(`/messages/${c.id}`);
  await flash(accept ? "Offer accepted" : "Offer declined", accept
    ? { detail: `₹${m.offerPricePerDay!.toLocaleString("en-IN")}/day now applies when this van is booked from its page.` }
    : {});
}
