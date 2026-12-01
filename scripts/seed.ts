// Resets the database and fills it with demo data: `npm run seed` (after `npm run db:migrate`).
// Dates are relative to today so the demo always has past, ongoing and upcoming trips.
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../lib/db/schema";
import { addDays, daysBetween, todayIso } from "../lib/dates";
import { estimateTrip } from "../lib/pricing";
import { drawScene, THEMES, type Theme } from "./scenes";

const root = path.resolve(import.meta.dirname, "..");
const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://camper:camper@localhost:5432/camper" });
const db = drizzle(pool, { schema });
const { users, vans, vanMedia, bookings, bookingEvents, vanBlocks, reviews, conversations, messages } = schema;

// ---- illustrated placeholder photos (no external image hosting needed) ----
const seedDir = path.join(root, "public", "seed");
fs.mkdirSync(seedDir, { recursive: true });
function scene(name: string, kind: "outside" | "inside" | "camp", theme: Theme) {
  fs.writeFileSync(path.join(seedDir, name + ".svg"), drawScene(kind, theme));
  return `/seed/${name}.svg`;
}

async function main() {
  await db.execute(sql`TRUNCATE users, sessions, otp_codes, vans, van_media, bookings, booking_events, van_blocks, reviews, conversations, messages RESTART IDENTITY CASCADE`);
  fs.mkdirSync(path.join(root, "data", "uploads"), { recursive: true });
  const today = todayIso();
  const d = (n: number) => addDays(today, n);

  // Demo phone numbers: +91 90000 0000N (not real). Log in with them over WhatsApp in dev mode too.
  let n = 0;
  const insUser = async (name: string, email: string, role: "host" | "renter", city: string) =>
    (await db.insert(users).values({ name, email, role, city, phone: `+91900000000${++n}` }).returning())[0].id;
  const hosts = {
    arjun: await insUser("Arjun Mehta", "arjun@example.com", "host", "Manali"),
    priya: await insUser("Priya Nair", "priya@example.com", "host", "Kochi"),
    vikram: await insUser("Vikram Singh", "vikram@example.com", "host", "Jaipur"),
    sara: await insUser("Sara D'Souza", "sara@example.com", "host", "Goa"),
  };
  const renters = {
    ananya: await insUser("Ananya Rao", "ananya@example.com", "renter", "Bengaluru"),
    rohan: await insUser("Rohan Gupta", "rohan@example.com", "renter", "Delhi"),
    meera: await insUser("Meera Iyer", "meera@example.com", "renter", "Mumbai"),
  };

  const vanData = [
    {
      host: hosts.arjun, title: "Himalayan Wanderer: 4-berth Force Traveller",
      description: "Built for mountain roads. Diesel heater for cold Spiti nights, solar so you can camp off-grid, and a proper kitchenette. Snow chains included in winter.",
      city: "Manali", state: "Himachal Pradesh", type: "campervan", make: "Force", model: "Traveller", year: 2022, fuel: "diesel",
      transmission: "manual", seats: 6, sleeps: 4, length: 5.9, mileage: 11,
      facilities: ["double_bed", "convertible_dinette", "bedding", "kitchen", "stove", "fridge", "sink", "toilet", "heater", "solar", "inverter", "charging", "awning", "camping_gear"],
      rules: "No smoking inside. Driver must be 25+ with 3 years of experience on hill roads.",
      price: 7800, km: 250, extra: 14, deposit: 20000,
      theme: THEMES.himalaya,
    },
    {
      host: hosts.priya, title: "Kerala Backroads Camper with AC",
      description: "Air-conditioned camper for the humid coast. Fits a family of four comfortably. Great for Munnar, Alleppey and Varkala.",
      city: "Kochi", state: "Kerala", type: "campervan", make: "Tata", model: "Winger", year: 2021, fuel: "diesel",
      transmission: "manual", seats: 5, sleeps: 4, length: 5.5, mileage: 12,
      facilities: ["double_bed", "bunk_beds", "bedding", "kitchen", "stove", "fridge", "sink", "ac", "inverter", "charging", "tv", "pet_friendly"],
      rules: "Pets welcome with a ₹1,000 cleaning fee.",
      price: 6500, km: 250, extra: 12, deposit: 15000,
      theme: THEMES.kerala,
    },
    {
      host: hosts.vikram, title: "Royal Rajasthan Motorhome (6 berth)",
      description: "A full motorhome with shower, toilet and hot water. Ideal for a Jaipur, Jodhpur, Jaisalmer desert loop with the whole family.",
      city: "Jaipur", state: "Rajasthan", type: "motorhome", make: "Eicher", model: "Skyline", year: 2023, fuel: "diesel",
      transmission: "manual", seats: 6, sleeps: 6, length: 7.4, mileage: 8,
      facilities: ["double_bed", "bunk_beds", "convertible_dinette", "bedding", "kitchen", "stove", "fridge", "microwave", "sink", "toilet", "shower", "hot_water", "ac", "solar", "inverter", "charging", "tv", "awning", "cctv"],
      rules: "Heavy vehicle: driver needs a valid licence for the class. Generator off after 10 PM.",
      price: 13500, km: 200, extra: 18, deposit: 30000,
      theme: THEMES.rajasthan,
    },
    {
      host: hosts.sara, title: "Goa Beach Pop-top for Two",
      description: "Compact and easy to drive and park. Pop-top roof bed, fridge for cold drinks, and a bike rack for exploring beach lanes.",
      city: "Goa", state: "Goa", type: "campervan", make: "Maruti", model: "Eeco", year: 2020, fuel: "petrol",
      transmission: "manual", seats: 4, sleeps: 2, length: 4.3, mileage: 15,
      facilities: ["pop_top", "bedding", "stove", "fridge", "charging", "bike_rack", "camping_gear", "pet_friendly"],
      rules: "Sand happens, but please shake out the bedding.",
      price: 3800, km: 300, extra: 10, deposit: 8000,
      theme: THEMES.goa,
    },
    {
      host: hosts.arjun, title: "Ladakh-ready 4x4 Thar with Roof Tent",
      description: "For the adventurous. 4x4 with a hard-shell rooftop tent, compressor fridge and recovery gear. Inner Line Permit help included.",
      city: "Leh", state: "Ladakh", type: "4x4", make: "Mahindra", model: "Thar", year: 2023, fuel: "diesel",
      transmission: "automatic", seats: 4, sleeps: 2, length: 4.0, mileage: 10,
      facilities: ["pop_top", "bedding", "stove", "fridge", "heater", "inverter", "charging", "camping_gear", "cctv"],
      rules: "No off-roading in restricted zones.",
      price: 8200, km: 250, extra: 15, deposit: 25000,
      theme: THEMES.ladakh,
    },
  ];

  const vanRows: (typeof vans.$inferSelect)[] = [];
  for (const [i, v] of vanData.entries()) {
    const [row] = await db.insert(vans).values({
      hostId: v.host, title: v.title, description: v.description, city: v.city, state: v.state, type: v.type as "campervan",
      make: v.make, model: v.model, year: v.year, fuel: v.fuel, transmission: v.transmission, seats: v.seats, sleeps: v.sleeps,
      lengthM: v.length, mileageKmpl: v.mileage, facilities: v.facilities, rules: v.rules, pricePerDay: v.price,
      kmPerDay: v.km, extraKmRate: v.extra, deposit: v.deposit, minDays: v.type === "motorhome" ? 3 : 2,
    }).returning();
    await db.insert(vanMedia).values([
      { vanId: row.id, kind: "image", url: scene(`van${i + 1}-outside`, "outside", v.theme), sort: 0, section: "exterior", caption: "Outside view" },
      { vanId: row.id, kind: "image", url: scene(`van${i + 1}-inside`, "inside", v.theme), sort: 1, section: "living", caption: "Inside the van" },
      { vanId: row.id, kind: "image", url: scene(`van${i + 1}-camp`, "camp", v.theme), sort: 2, section: "outdoor", caption: "Camp set-up" },
    ]);
    vanRows.push(row);
  }

  type Status = "requested" | "accepted" | "declined" | "cancelled" | "completed";
  async function book(vi: number, renterId: number, start: string, end: string, status: Status, o: { km?: number; actualKm?: number; review?: [number, string]; note?: string } = {}) {
    const v = vanRows[vi];
    const days = daysBetween(start, end);
    const estKm = o.km ?? v.kmPerDay * days;
    const rates = { pricePerDay: v.pricePerDay, kmPerDay: v.kmPerDay, extraKmRate: v.extraKmRate };
    const [b] = await db.insert(bookings).values({
      vanId: v.id, renterId, startDate: start, endDate: end, guests: 2, estKm, ...rates,
      quotedTotal: estimateTrip(rates, days, estKm).total, status,
      actualKm: status === "completed" ? o.actualKm ?? estKm : null,
      finalTotal: status === "completed" ? estimateTrip(rates, days, o.actualKm ?? estKm).total : null,
    }).returning();
    const at = (day: string) => `${day} 10:00:00+05:30`;
    const events: (typeof bookingEvents.$inferInsert)[] = [{ bookingId: b.id, actorId: renterId, status: "requested", createdAt: at(addDays(start, -20)) }];
    if (["accepted", "completed"].includes(status)) events.push({ bookingId: b.id, actorId: v.hostId, status: "accepted", createdAt: at(addDays(start, -19)) });
    if (status === "completed") events.push({ bookingId: b.id, actorId: v.hostId, status: "completed", note: `${o.actualKm ?? estKm} km driven`, createdAt: at(end) });
    if (status === "cancelled" || status === "declined") events.push({ bookingId: b.id, actorId: status === "cancelled" ? renterId : v.hostId, status, note: o.note ?? "", createdAt: at(addDays(start, -10)) });
    await db.insert(bookingEvents).values(events);
    if (o.review) await db.insert(reviews).values({ vanId: v.id, userId: renterId, bookingId: b.id, rating: o.review[0], comment: o.review[1], createdAt: at(end) });
    return b;
  }

  // Past trips with reviews
  await book(0, renters.ananya, d(-60), d(-55), "completed", { actualKm: 1420, review: [5, "Spiti in October was magical and the heater was a lifesaver. Arjun shared great route tips."] });
  await book(0, renters.rohan, d(-170), d(-166), "completed", { review: [4, "Solid van, kitchen well stocked. The clutch takes getting used to on hairpins."] });
  await book(1, renters.meera, d(-108), d(-104), "completed", { actualKm: 1150, review: [5, "Spotless, and the AC made the backwaters trip so comfortable with kids."] });
  await book(2, renters.rohan, d(-30), d(-25), "completed", { review: [5, "Like a hotel on wheels. Sunset at Sam dunes with a hot shower after!"] });
  await book(3, renters.ananya, d(-72), d(-69), "completed", { review: [4, "Perfect for two. Pop-top is cosy, parking was easy everywhere."] });
  // Completed but not yet reviewed (Rohan can review the Kerala camper)
  await book(1, renters.rohan, d(-14), d(-10), "completed", { actualKm: 1300 });
  // On the road right now: Arjun needs to close it when the van is back
  await book(0, renters.rohan, d(-3), d(2), "accepted", { km: 1100 });
  // Upcoming confirmed trips
  await book(0, renters.ananya, d(10), d(14), "accepted");
  await book(2, renters.ananya, d(20), d(26), "accepted", { km: 1600 });
  // Two renters asking for overlapping dates: accepting one auto-declines the other
  await book(0, renters.meera, d(19), d(25), "requested", { km: 1800 });
  await book(0, renters.rohan, d(21), d(24), "requested");
  await book(3, renters.meera, d(5), d(8), "requested");
  // History
  await book(1, renters.ananya, d(30), d(33), "cancelled", { note: "Plans changed, sorry!" });
  await book(3, renters.rohan, d(-40), d(-37), "declined", { note: "Van is in for servicing that week." });

  // Host blocks
  await db.insert(vanBlocks).values([
    { vanId: vanRows[0].id, startDate: d(30), endDate: d(35), note: "Annual servicing" },
    { vanId: vanRows[3].id, startDate: d(12), endDate: d(15), note: "Family trip" },
  ]);

  // A bargaining chat
  const [c] = await db.insert(conversations).values({ vanId: vanRows[2].id, renterId: renters.meera, hostId: hosts.vikram }).returning();
  const t = (h: string) => `${d(-3)} ${h}:00+05:30`;
  await db.insert(messages).values([
    { conversationId: c.id, senderId: renters.meera, body: "Hi Vikram! Planning a 7-day desert loop next month for 5 of us. Is the motorhome free?", createdAt: t("09:10") },
    { conversationId: c.id, senderId: hosts.vikram, body: "Namaste Meera, yes it's free. Peak season, but happy to work something out for a week.", createdAt: t("09:25") },
    { conversationId: c.id, senderId: renters.meera, body: "Would you do this for a 7-day booking?", offerPricePerDay: 11500, offerStatus: "pending", createdAt: t("09:31") },
  ]);

  console.log(`Seeded ${Object.keys(hosts).length} hosts, ${Object.keys(renters).length} renters, ${vanRows.length} vans (today = ${today}).`);
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
