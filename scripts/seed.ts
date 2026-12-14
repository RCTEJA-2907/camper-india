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
import { CIRCUITS } from "./circuits-data";
import { SEED_STORIES } from "./stories-data";
import { SEED_BUILDERS } from "./builders-data";
import { prefillBuilders } from "./prefill-builders.mjs";

const root = path.resolve(import.meta.dirname, "..");
const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://camper:camper@localhost:5432/camper" });
const db = drizzle(pool, { schema });
const { users, vans, vanMedia, bookings, bookingEvents, vanBlocks, reviews, conversations, messages } = schema;
const { places, circuits, circuitStops, circuitFollows, placeCheckins, stories, storyCheers } = schema;
const { builders, builderMedia, quoteRequests, quoteMessages } = schema;

// ---- illustrated placeholder photos (no external image hosting needed) ----
const seedDir = path.join(root, "public", "seed");
fs.mkdirSync(seedDir, { recursive: true });
function scene(name: string, kind: "outside" | "inside" | "camp", theme: Theme) {
  fs.writeFileSync(path.join(seedDir, name + ".svg"), drawScene(kind, theme));
  return `/seed/${name}.svg`;
}

async function main() {
  await db.execute(sql`TRUNCATE builder_claims, quote_messages, quote_requests, builder_media, builders, story_cheers, stories, place_checkins, circuit_follows, circuit_stops, circuits, places, users, sessions, otp_codes, vans, van_media, bookings, booking_events, van_blocks, reviews, conversations, messages RESTART IDENTITY CASCADE`);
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
  // Added after the renters so the earlier demo phone numbers stay the same.
  const banri = await insUser("Banri Lyngdoh", "banri@example.com", "host", "Guwahati");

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
    {
      host: banri, title: "Meghalaya Cloud Camper",
      description: "A sturdy high-roof camper set up for the Northeast: good ground clearance, rain awning, a heater for Tawang nights and a fridge stocked with local tea. Permit help for Arunachal included.",
      city: "Guwahati", state: "Assam", type: "campervan", make: "Force", model: "Traveller", year: 2021, fuel: "diesel",
      transmission: "manual", seats: 5, sleeps: 3, length: 5.5, mileage: 11,
      facilities: ["double_bed", "bedding", "kitchen", "stove", "fridge", "sink", "heater", "inverter", "charging", "awning", "camping_gear"],
      rules: "Driver must be comfortable on hill roads. No smoking inside.",
      price: 6800, km: 250, extra: 13, deposit: 18000,
      theme: THEMES.northeast,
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

  // ---- community: circuits, check-ins and stories ----
  const placeIds = new Map<string, number>();
  const circuitIds = new Map<string, number>();
  for (const c of CIRCUITS) {
    const [row] = await db.insert(circuits).values({
      slug: c.slug, title: c.title, tagline: c.tagline, description: c.description, region: c.region, states: c.states,
      startCity: c.startCity, endCity: c.endCity, days: c.days, distanceKm: c.distanceKm, bestSeason: c.bestSeason,
      difficulty: c.difficulty, tone: c.tone, badgeName: c.badgeName, tips: c.tips,
      coverUrl: scene(`circuit-${c.slug}`, "outside", THEMES[c.theme]),
    }).returning();
    circuitIds.set(c.slug, row.id);
    for (const [i, p] of c.stops.entries()) {
      let pid = placeIds.get(p.slug);
      if (!pid) {
        [{ id: pid }] = await db.insert(places).values({
          slug: p.slug, name: p.name, state: p.state, kind: p.kind, lat: p.lat, lng: p.lng, blurb: p.blurb, campTip: p.campTip ?? "",
        }).returning({ id: places.id });
        placeIds.set(p.slug, pid);
      }
      await db.insert(circuitStops).values({ circuitId: row.id, placeId: pid, sort: i, note: p.note ?? "" });
    }
  }

  // Who has been where. Completing every stop of a followed circuit earns its badge.
  async function travelled(userId: number, slug: string, stopSlugs: string[] | "all", daysAgo: number) {
    const c = CIRCUITS.find((x) => x.slug === slug)!;
    const list = stopSlugs === "all" ? c.stops.map((p) => p.slug) : stopSlugs;
    const at = (i: number) => `${d(-daysAgo + Math.floor(i / 2))} 18:00:00+05:30`;
    await db.insert(placeCheckins).values(list.map((p, i) => ({ userId, placeId: placeIds.get(p)!, createdAt: at(i) }))).onConflictDoNothing();
    await db.insert(circuitFollows).values({
      userId, circuitId: circuitIds.get(slug)!, startedAt: at(0),
      completedAt: list.length === c.stops.length ? at(list.length - 1) : null,
    });
  }
  await travelled(renters.ananya, "spiti-loop", ["manali", "atal-tunnel", "chandratal", "kunzum-la", "key", "langza", "dhankar", "tabo"], 60);
  await travelled(renters.ananya, "konkan-coast", ["fontainhas", "palolem", "gokarna"], 72);
  await travelled(renters.rohan, "rajasthan-heritage", ["amber-fort", "hawa-mahal", "pushkar", "mehrangarh", "jaisalmer-fort", "kuldhara", "sam-dunes"], 30);
  await travelled(renters.meera, "kerala-backwaters", "all", 108);
  await travelled(renters.rohan, "kerala-backwaters", ["fort-kochi", "munnar", "alleppey"], 14);
  await db.insert(circuitFollows).values({ userId: renters.meera, circuitId: circuitIds.get("rajasthan-heritage")! });

  const who = { ...renters, ...hosts } as Record<string, number>;
  for (const [i, st] of SEED_STORIES.entries()) {
    const [row] = await db.insert(stories).values({
      authorId: who[st.author], title: st.title, excerpt: st.excerpt, body: st.body, videoIds: st.videoIds ?? [],
      circuitId: st.circuit ? circuitIds.get(st.circuit)! : null, vanId: st.van !== undefined ? vanRows[st.van].id : null,
      tripDays: st.tripDays, tripMonth: d(-st.tripAgo).slice(0, 7),
      coverUrl: st.cover ? scene(`story${i + 1}`, st.cover.kind, THEMES[st.cover.theme]) : null,
      createdAt: `${d(-st.daysAgo)} 20:30:00+05:30`,
    }).returning();
    const fans = Object.values(who).filter((u) => u !== who[st.author]).slice(0, st.cheers);
    if (fans.length) await db.insert(storyCheers).values(fans.map((userId) => ({ storyId: row.id, userId })));
  }

  // ---- campervan builders and quote requests ----
  const builderIds = new Map<string, { id: number; ownerId: number }>();
  for (const [i, b] of SEED_BUILDERS.entries()) {
    const [owner] = await db.insert(users).values({
      name: b.owner, email: `${b.slug.split("-")[0]}@example.com`, role: "builder", city: b.city, phone: `+91900000010${i}`,
    }).returning();
    const [row] = await db.insert(builders).values({
      ownerId: owner.id, slug: b.slug, name: b.name, tagline: b.tagline, about: b.about, city: b.city, state: b.state,
      services: b.services, baseVehicles: b.vehicles, priceFrom: b.priceFrom, priceTo: b.priceTo, leadWeeks: b.leadWeeks,
      buildsDone: b.buildsDone, since: b.since, verified: b.verified, instagram: b.instagram ?? null, phone: owner.phone,
    }).returning();
    await db.insert(builderMedia).values(b.photos.map((p, j) => ({
      builderId: row.id, sort: j, caption: p.caption, url: scene(`build-${b.slug}-${j + 1}`, p.kind, THEMES[p.theme ?? b.theme]),
    })));
    builderIds.set(b.slug, { id: row.id, ownerId: owner.id });
  }
  // Rental vans these workshops built, and vans the builders own: showcase builds and one for rent.
  const credit: [number, string][] = [[0, "ghats-gears-campervans"], [1, "backwater-box-campers"], [2, "thar-nomad-coachworks"], [3, "tiffin-box-vans"], [4, "dhauladhar-overland-works"]];
  for (const [vi, slug] of credit) await db.update(vans).set({ builderId: builderIds.get(slug)!.id }).where(sql`${vans.id} = ${vanRows[vi].id}`);
  const builderVans = [
    { slug: "ghats-gears-campervans", forRent: false, title: "Sahyadri Nomad: Traveller 3350 family build", city: "Pune", state: "Maharashtra", type: "campervan", make: "Force", model: "Traveller 3350", year: 2025, sleeps: 4, seats: 6, theme: "himalaya",
      description: "Built for a family of four from Mumbai: fixed rear bed plus a dinette that turns into a second double, 400 Ah lithium with 600 W solar, 2 kW diesel heater, 80 L water with an outdoor shower and a walnut kitchen with a 65 L fridge. Ten weeks from go-ahead to hand-over, registered as a caravan.",
      facilities: ["double_bed", "convertible_dinette", "kitchen", "stove", "fridge", "sink", "heater", "solar", "inverter", "charging", "awning"] },
    { slug: "ghats-gears-campervans", forRent: true, title: "Ghats & Gears demo van: try before you build", city: "Pune", state: "Maharashtra", type: "campervan", make: "Tata", model: "Winger", year: 2024, sleeps: 2, seats: 4, theme: "kerala",
      description: "Our own demo build. Rent it for a weekend in the Western Ghats before you decide on your own van; we take the rent off your build price if you go ahead with us.",
      facilities: ["double_bed", "bedding", "kitchen", "stove", "fridge", "sink", "solar", "inverter", "charging"], price: 5200 },
    { slug: "dhauladhar-overland-works", forRent: false, title: "Isuzu D-Max with removable camper box", city: "Dharamshala", state: "Himachal Pradesh", type: "4x4", make: "Isuzu", model: "D-Max V-Cross", year: 2024, sleeps: 2, seats: 4, theme: "ladakh",
      description: "Aluminium camper box that comes off in 20 minutes, with a pop-top bed, 12 V compressor fridge, diesel heater and 200 Ah lithium. Built for a couple who drive to Ladakh every summer and use the pickup for work the rest of the year.",
      facilities: ["pop_top", "bedding", "stove", "fridge", "heater", "inverter", "charging", "camping_gear"] },
    { slug: "tiffin-box-vans", forRent: false, title: "Supro micro-camper for weekend getaways", city: "Bengaluru", state: "Karnataka", type: "campervan", make: "Mahindra", model: "Supro", year: 2023, sleeps: 2, seats: 2, theme: "goa",
      description: "A tiny camper on a Supro van: full-width bed with storage under it, a pull-out kitchen at the back and a 1 kWh power station. Built in four weeks for under ₹3L.",
      facilities: ["bedding", "stove", "fridge", "charging"] },
  ];
  for (const [i, bv] of builderVans.entries()) {
    const b = builderIds.get(bv.slug)!;
    const [row] = await db.insert(vans).values({
      hostId: b.ownerId, builderId: b.id, forRent: bv.forRent, title: bv.title, description: bv.description, city: bv.city, state: bv.state,
      type: bv.type as "campervan", make: bv.make, model: bv.model, year: bv.year, sleeps: bv.sleeps, seats: bv.seats, facilities: bv.facilities,
      pricePerDay: bv.price ?? 0, kmPerDay: bv.forRent ? 250 : 0, extraKmRate: bv.forRent ? 12 : 0, deposit: bv.forRent ? 15000 : 0, minDays: 2,
    }).returning();
    await db.insert(vanMedia).values([
      { vanId: row.id, kind: "image", url: scene(`build-van${i + 1}-outside`, "outside", THEMES[bv.theme]), sort: 0, section: "exterior", caption: "Outside view" },
      { vanId: row.id, kind: "image", url: scene(`build-van${i + 1}-inside`, "inside", THEMES[bv.theme]), sort: 1, section: "living", caption: "Inside the build" },
      { vanId: row.id, kind: "image", url: scene(`build-van${i + 1}-camp`, "camp", THEMES[bv.theme]), sort: 2, section: "outdoor", caption: "Camp set-up" },
    ]);
  }
  const at = (daysAgo: number, hm: string) => `${d(-daysAgo)} ${hm}:00+05:30`;
  async function quote(slug: string, requesterId: number, v: Partial<typeof quoteRequests.$inferInsert> & { details: string; baseVehicle: string },
    thread: { from: "builder" | "me"; body: string; amount?: number; weeks?: number; daysAgo: number; hm: string }[], daysAgo: number, seen = true) {
    const b = builderIds.get(slug)!;
    const last = thread.at(-1);
    const updatedAt = last ? at(last.daysAgo, last.hm) : at(daysAgo, "10:00");
    const [q] = await db.insert(quoteRequests).values({
      builderId: b.id, requesterId, timeline: "3m", sleeps: 2, ...v,
      createdAt: at(daysAgo, "10:00"), updatedAt, requesterSeenAt: seen ? updatedAt : at(daysAgo, "10:00"),
      builderSeenAt: last && seen ? updatedAt : null,
    }).returning();
    if (thread.length) await db.insert(quoteMessages).values(thread.map((m) => ({
      quoteId: q.id, senderId: m.from === "builder" ? b.ownerId : requesterId, body: m.body, amount: m.amount ?? null, weeks: m.weeks ?? null, createdAt: at(m.daysAgo, m.hm),
    })));
  }
  await quote("ghats-gears-campervans", renters.ananya, {
    baseVehicle: "force_traveller", ownsVehicle: false, services: ["full_build", "electrical", "climate"], budget: 1500000, city: "Bengaluru",
    contactPhone: "+919000000005", status: "quoted", quotedAmount: 1240000, quotedWeeks: 10,
    details: "After renting Arjun's Traveller for Spiti, my partner and I want our own! Two of us, mostly Himalayan trips and some remote work. Fixed bed, small kitchen with fridge, diesel heater, enough solar for laptops. We'd need help buying a used Traveller too.",
  }, [
    { from: "builder", body: "Hi Ananya, lovely to hear Spiti got you hooked! Do you want a toilet on board, or is a portable one fine? And how tall are you both? It decides if we raise the roof.", daysAgo: 6, hm: "11:20" },
    { from: "me", body: "Portable is fine. I'm 5'6\", he's 6'0\".", daysAgo: 6, hm: "13:05" },
    { from: "builder", body: "Then a high-roof Traveller 3350 works without a roof raise. Price includes a used Traveller sourcing fee, insulation, fixed east-west bed, kitchen with 50 L fridge, 2 kW diesel heater, 300 Ah lithium and 400 W solar.", amount: 1240000, weeks: 10, daysAgo: 5, hm: "18:40" },
  ], 7);
  await quote("ghats-gears-campervans", renters.rohan, {
    baseVehicle: "tata_winger", ownsVehicle: true, services: ["full_build", "kitchen", "water"], sleeps: 4, budget: 1000000, timeline: "6m", city: "Delhi",
    contactPhone: "+919000000006",
    details: "I have a 2021 Winger (school-van spec) and want a family camper for 2 adults and 2 kids. Bunks for the kids, a kitchen, and a water tank with an outdoor shower. Can drive it down to Pune.",
  }, [], 1, false);
  await quote("thar-nomad-coachworks", renters.meera, {
    baseVehicle: "truck", ownsVehicle: false, services: ["motorhome", "water", "climate"], sleeps: 6, budget: 4000000, timeline: "6m", city: "Mumbai",
    contactPhone: "+919000000007", status: "accepted", quotedAmount: 3850000, quotedWeeks: 16,
    details: "We loved Vikram's motorhome in Rajasthan. We want a similar 6-berth for our extended family, with shower, toilet and two ACs. Planning to also rent it out when we're not using it.",
  }, [
    { from: "builder", body: "Namaste Meera ji. For 6 berths with two ACs we suggest the Eicher 7.4 m chassis. Chassis, build and registration all included.", amount: 3850000, weeks: 16, daysAgo: 20, hm: "12:00" },
    { from: "me", body: "Accepted the quote of ₹38.5L. Let's talk next steps!", daysAgo: 18, hm: "19:30" },
    { from: "builder", body: "Wonderful! I'll call you tomorrow to set up a visit to the workshop.", daysAgo: 18, hm: "20:10" },
  ], 22);
  await quote("dhauladhar-overland-works", renters.rohan, {
    baseVehicle: "suv", ownsVehicle: true, services: ["overland", "pop_top"], budget: 300000, timeline: "asap", city: "Delhi",
    contactPhone: "+919000000006",
    details: "Thar 2023 automatic. Want a hard-shell roof tent, fridge, dual battery and recovery kit before a Ladakh trip in June.",
  }, [], 2, false);

  console.log(`Seeded ${SEED_BUILDERS.length} builders and 4 quote requests.`);
  // Plus the real businesses' unclaimed pages, as production has them.
  await prefillBuilders(pool);
  console.log(`Seeded ${CIRCUITS.length} circuits, ${placeIds.size} places, ${SEED_STORIES.length} stories.`);
  console.log(`Seeded ${Object.keys(hosts).length + 1} hosts, ${Object.keys(renters).length} renters, ${vanRows.length} vans (today = ${today}).`);
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
