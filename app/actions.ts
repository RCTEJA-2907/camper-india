"use server";

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { get, run, UPLOAD_DIR } from "@/lib/db";
import { clearSession, requireUser, setSession } from "@/lib/auth";
import { FACILITY_BY_KEY } from "@/lib/facilities";
import { daysBetween, estimateTrip } from "@/lib/pricing";
import { detectPlatform } from "@/lib/ai-listing";
import { agreedPrice } from "@/lib/queries";
import type { Booking, Message, User, Van } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const num = (fd: FormData, k: string) => {
  const v = Number(fd.get(k));
  return Number.isFinite(v) ? v : 0;
};

// ---------- auth (demo) ----------

export async function loginAs(fd: FormData) {
  const id = num(fd, "userId");
  if (!get("SELECT id FROM users WHERE id = ?", id)) redirect("/login");
  await setSession(id);
  const u = get<User>("SELECT * FROM users WHERE id = ?", id)!;
  redirect(u.role === "host" ? "/host" : "/");
}

export async function signup(fd: FormData) {
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const role = str(fd, "role") === "host" ? "host" : "renter";
  if (!name || !email) redirect("/login?error=missing");
  const existing = get<User>("SELECT * FROM users WHERE email = ?", email);
  const id = existing
    ? existing.id
    : Number(run("INSERT INTO users (name, email, role, city) VALUES (?, ?, ?, ?)", name, email, role, str(fd, "city") || null).lastInsertRowid);
  await setSession(id);
  redirect(role === "host" ? "/host" : "/");
}

export async function logout() {
  await clearSession();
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
  await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return { kind, url: `/api/uploads/${name}` };
}

export async function createVan(fd: FormData) {
  const host = await requireUser("host");
  const facilities = fd.getAll("facilities").map(String).filter((k) => FACILITY_BY_KEY[k]);
  const sourceVideo = str(fd, "source_video_url") || null;

  const res = run(
    `INSERT INTO vans (host_id, title, description, city, state, type, make, model, year, fuel, transmission,
      seats, sleeps, length_m, mileage_kmpl, facilities, rules, price_per_day, km_per_day, extra_km_rate, deposit,
      source_video_url, ai_draft)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    host.id,
    str(fd, "title") || "Untitled campervan",
    str(fd, "description"),
    str(fd, "city"),
    str(fd, "state"),
    str(fd, "type") || "campervan",
    str(fd, "make"),
    str(fd, "model"),
    num(fd, "year") || null,
    str(fd, "fuel") || "diesel",
    str(fd, "transmission") || "manual",
    num(fd, "seats") || 4,
    num(fd, "sleeps") || 2,
    num(fd, "length_m") || null,
    num(fd, "mileage_kmpl") || null,
    JSON.stringify(facilities),
    str(fd, "rules"),
    num(fd, "price_per_day"),
    num(fd, "km_per_day"),
    num(fd, "extra_km_rate"),
    num(fd, "deposit"),
    sourceVideo,
    str(fd, "ai_draft") || null,
  );
  const vanId = Number(res.lastInsertRowid);

  let sort = 0;
  for (const f of fd.getAll("media")) {
    const saved = await saveUpload(f as File);
    if (saved) run("INSERT INTO van_media (van_id, kind, url, sort) VALUES (?,?,?,?)", vanId, saved.kind, saved.url, sort++);
  }
  if (sourceVideo) {
    const { embedUrl } = detectPlatform(sourceVideo);
    if (embedUrl) run("INSERT INTO van_media (van_id, kind, url, sort) VALUES (?,?,?,?)", vanId, "embed", embedUrl, sort++);
  }

  revalidatePath("/");
  redirect(`/vans/${vanId}?created=1`);
}

// ---------- bookings ----------

export async function requestBooking(fd: FormData) {
  const renter = await requireUser("renter");
  const van = get<Van>("SELECT * FROM vans WHERE id = ?", num(fd, "vanId"));
  if (!van) redirect("/");
  const start = str(fd, "start_date");
  const end = str(fd, "end_date");
  if (!start || !end || end <= start) redirect(`/vans/${van.id}?error=dates`);
  const days = daysBetween(start, end);
  const estKm = num(fd, "est_km");
  const price = agreedPrice(van, renter.id);
  const est = estimateTrip({ ...van, price_per_day: price }, days, estKm);
  run(
    `INSERT INTO bookings (van_id, renter_id, start_date, end_date, guests, est_km, price_per_day, quoted_total)
     VALUES (?,?,?,?,?,?,?,?)`,
    van.id, renter.id, start, end, Math.max(1, num(fd, "guests")), estKm, price, est.total,
  );
  redirect("/trips?requested=1");
}

export async function setBookingStatus(fd: FormData) {
  const user = await requireUser();
  const b = get<Booking & { host_id: number }>(
    "SELECT b.*, v.host_id FROM bookings b JOIN vans v ON v.id = b.van_id WHERE b.id = ?",
    num(fd, "bookingId"),
  );
  const status = str(fd, "status");
  if (!b) return;
  const hostMove = user.id === b.host_id && (status === "accepted" || status === "declined");
  const renterMove = user.id === b.renter_id && status === "cancelled";
  if (hostMove || renterMove) run("UPDATE bookings SET status = ? WHERE id = ?", status, b.id);
  revalidatePath("/host");
  revalidatePath("/trips");
}

export async function addReview(fd: FormData) {
  const renter = await requireUser("renter");
  const booking = get<Booking>(
    "SELECT * FROM bookings WHERE id = ? AND renter_id = ? AND status = 'accepted'",
    num(fd, "bookingId"),
    renter.id,
  );
  if (!booking) return;
  if (get("SELECT id FROM reviews WHERE booking_id = ?", booking.id)) return;
  const rating = Math.min(5, Math.max(1, num(fd, "rating")));
  run(
    "INSERT INTO reviews (van_id, user_id, booking_id, rating, comment) VALUES (?,?,?,?,?)",
    booking.van_id, renter.id, booking.id, rating, str(fd, "comment"),
  );
  revalidatePath(`/vans/${booking.van_id}`);
  revalidatePath("/trips");
}

// ---------- messaging & bargaining ----------

export async function startConversation(fd: FormData) {
  const renter = await requireUser("renter");
  const van = get<Van>("SELECT * FROM vans WHERE id = ?", num(fd, "vanId"));
  if (!van) redirect("/");
  run("INSERT OR IGNORE INTO conversations (van_id, renter_id, host_id) VALUES (?,?,?)", van.id, renter.id, van.host_id);
  const c = get<{ id: number }>("SELECT id FROM conversations WHERE van_id = ? AND renter_id = ?", van.id, renter.id)!;
  redirect(`/messages/${c.id}`);
}

async function conversationFor(userId: number, conversationId: number) {
  return get<{ id: number; renter_id: number; host_id: number; van_id: number }>(
    "SELECT * FROM conversations WHERE id = ? AND (renter_id = ? OR host_id = ?)",
    conversationId, userId, userId,
  );
}

export async function sendMessage(fd: FormData) {
  const user = await requireUser();
  const c = await conversationFor(user.id, num(fd, "conversationId"));
  if (!c) return;
  const body = str(fd, "body");
  const offer = num(fd, "offer") || null;
  if (!body && !offer) return;
  if (offer) {
    // A new offer replaces any older pending one in this chat.
    run("UPDATE messages SET offer_status = 'declined' WHERE conversation_id = ? AND offer_status = 'pending'", c.id);
  }
  run(
    "INSERT INTO messages (conversation_id, sender_id, body, offer_price_per_day, offer_status) VALUES (?,?,?,?,?)",
    c.id, user.id, body, offer, offer ? "pending" : null,
  );
  revalidatePath(`/messages/${c.id}`);
}

export async function respondToOffer(fd: FormData) {
  const user = await requireUser();
  const m = get<Message>("SELECT * FROM messages WHERE id = ?", num(fd, "messageId"));
  if (!m || m.offer_status !== "pending" || m.sender_id === user.id) return;
  const c = await conversationFor(user.id, m.conversation_id);
  if (!c) return;
  const accept = str(fd, "decision") === "accept";
  run("UPDATE messages SET offer_status = ? WHERE id = ?", accept ? "accepted" : "declined", m.id);
  run(
    "INSERT INTO messages (conversation_id, sender_id, body) VALUES (?,?,?)",
    c.id, user.id,
    accept
      ? `Deal! ₹${m.offer_price_per_day!.toLocaleString("en-IN")}/day is accepted. Book from the van page and this price applies.`
      : "Sorry, I can't do that price.",
  );
  revalidatePath(`/messages/${c.id}`);
}
