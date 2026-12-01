// Resets the database and fills it with demo data: `npm run seed`
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const dbFile = path.join(root, "data", "camper.db");
fs.mkdirSync(path.join(root, "data", "uploads"), { recursive: true });
for (const f of [dbFile, dbFile + "-wal", dbFile + "-shm"]) fs.rmSync(f, { force: true });

const db = new DatabaseSync(dbFile);
db.exec("PRAGMA foreign_keys = ON;");
db.exec(fs.readFileSync(path.join(root, "lib", "schema.sql"), "utf8"));

// ---- illustrated placeholder photos (no external image hosting needed) ----
const seedDir = path.join(root, "public", "seed");
fs.mkdirSync(seedDir, { recursive: true });
function scene(name, { sky, ground, body, accent, sun = "#fde68a", mountains = "#64748b", inside = false }) {
  const svg = inside
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="${body}"/>
<rect x="40" y="60" width="300" height="200" rx="16" fill="${sky}"/><path d="M40 220 L140 140 L220 200 L340 120 V260 H40Z" fill="${mountains}"/>
<rect x="40" y="380" width="720" height="180" rx="20" fill="${accent}"/><rect x="60" y="340" width="300" height="60" rx="14" fill="#f5f5f4"/>
<rect x="420" y="80" width="340" height="250" rx="12" fill="#e7e5e4"/><rect x="440" y="100" width="140" height="210" rx="8" fill="#d6d3d1"/>
<circle cx="680" cy="160" r="30" fill="#a8a29e"/><rect x="620" y="230" width="120" height="60" rx="6" fill="#78716c"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="${sky}"/>
<circle cx="640" cy="120" r="55" fill="${sun}"/>
<path d="M0 380 L150 220 L280 330 L420 180 L600 360 L800 240 V600 H0Z" fill="${mountains}"/>
<rect y="420" width="800" height="180" fill="${ground}"/>
<g transform="translate(180 300)"><rect x="0" y="40" width="430" height="150" rx="28" fill="${body}"/>
<path d="M330 40 H390 Q430 40 430 90 V110 H330Z" fill="#cbd5e1"/><rect x="40" y="70" width="110" height="55" rx="8" fill="#cbd5e1"/>
<rect x="170" y="70" width="120" height="55" rx="8" fill="#cbd5e1"/><rect x="0" y="140" width="430" height="16" fill="${accent}"/>
<rect x="30" y="20" width="180" height="22" rx="6" fill="${accent}"/>
<circle cx="90" cy="195" r="36" fill="#1c1917"/><circle cx="90" cy="195" r="14" fill="#a8a29e"/>
<circle cx="340" cy="195" r="36" fill="#1c1917"/><circle cx="340" cy="195" r="14" fill="#a8a29e"/></g></svg>`;
  fs.writeFileSync(path.join(seedDir, name + ".svg"), svg);
  return `/seed/${name}.svg`;
}

// ---- users ----
const user = db.prepare("INSERT INTO users (name, email, role, city) VALUES (?,?,?,?)");
const id = (r) => Number(r.lastInsertRowid);
const hosts = {
  arjun: id(user.run("Arjun Mehta", "arjun@example.com", "host", "Manali")),
  priya: id(user.run("Priya Nair", "priya@example.com", "host", "Kochi")),
  vikram: id(user.run("Vikram Singh", "vikram@example.com", "host", "Jaipur")),
  sara: id(user.run("Sara D'Souza", "sara@example.com", "host", "Goa")),
};
const renters = {
  ananya: id(user.run("Ananya Rao", "ananya@example.com", "renter", "Bengaluru")),
  rohan: id(user.run("Rohan Gupta", "rohan@example.com", "renter", "Delhi")),
  meera: id(user.run("Meera Iyer", "meera@example.com", "renter", "Mumbai")),
};

// ---- vans ----
const vanStmt = db.prepare(`INSERT INTO vans (host_id, title, description, city, state, type, make, model, year, fuel,
  transmission, seats, sleeps, length_m, mileage_kmpl, facilities, rules, price_per_day, km_per_day, extra_km_rate, deposit)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const mediaStmt = db.prepare("INSERT INTO van_media (van_id, kind, url, sort) VALUES (?,?,?,?)");

const vans = [
  {
    host: hosts.arjun, title: "Himalayan Wanderer: 4-berth Force Traveller",
    description: "Built for mountain roads. Diesel heater for cold Spiti nights, solar so you can camp off-grid, and a proper kitchenette. Snow chains included in winter.",
    city: "Manali", state: "Himachal Pradesh", type: "campervan", make: "Force", model: "Traveller", year: 2022, fuel: "diesel",
    transmission: "manual", seats: 6, sleeps: 4, length: 5.9, mileage: 11,
    facilities: ["double_bed", "convertible_dinette", "bedding", "kitchen", "stove", "fridge", "sink", "toilet", "heater", "solar", "inverter", "charging", "awning", "camping_gear"],
    rules: "No smoking inside. Driver must be 25+ with 3 years of experience on hill roads.",
    price: 7800, km: 250, extra: 14, deposit: 20000,
    colors: { sky: "#bae6fd", ground: "#e2e8f0", body: "#f8fafc", accent: "#ea580c", mountains: "#94a3b8" },
  },
  {
    host: hosts.priya, title: "Kerala Backroads Camper with AC",
    description: "Air-conditioned camper for the humid coast. Fits a family of four comfortably. Great for Munnar, Alleppey and Varkala.",
    city: "Kochi", state: "Kerala", type: "campervan", make: "Tata", model: "Winger", year: 2021, fuel: "diesel",
    transmission: "manual", seats: 5, sleeps: 4, length: 5.5, mileage: 12,
    facilities: ["double_bed", "bunk_beds", "bedding", "kitchen", "stove", "fridge", "sink", "ac", "inverter", "charging", "tv", "pet_friendly"],
    rules: "Pets welcome with a ₹1,000 cleaning fee.",
    price: 6500, km: 250, extra: 12, deposit: 15000,
    colors: { sky: "#a7f3d0", ground: "#65a30d", body: "#fef3c7", accent: "#15803d", mountains: "#166534" },
  },
  {
    host: hosts.vikram, title: "Royal Rajasthan Motorhome (6 berth)",
    description: "A full motorhome with shower, toilet and hot water. Ideal for a Jaipur, Jodhpur, Jaisalmer desert loop with the whole family.",
    city: "Jaipur", state: "Rajasthan", type: "motorhome", make: "Eicher", model: "Skyline", year: 2023, fuel: "diesel",
    transmission: "manual", seats: 6, sleeps: 6, length: 7.4, mileage: 8,
    facilities: ["double_bed", "bunk_beds", "convertible_dinette", "bedding", "kitchen", "stove", "fridge", "microwave", "sink", "toilet", "shower", "hot_water", "ac", "solar", "inverter", "charging", "tv", "awning", "cctv"],
    rules: "Heavy vehicle: driver needs a valid licence for the class. Generator off after 10 PM.",
    price: 13500, km: 200, extra: 18, deposit: 30000,
    colors: { sky: "#fed7aa", ground: "#fcd34d", body: "#ffffff", accent: "#b91c1c", mountains: "#d97706", sun: "#fff7ed" },
  },
  {
    host: hosts.sara, title: "Goa Beach Pop-top for Two",
    description: "Compact and easy to drive and park. Pop-top roof bed, fridge for cold drinks, and a bike rack for exploring beach lanes.",
    city: "Goa", state: "Goa", type: "campervan", make: "Maruti", model: "Eeco", year: 2020, fuel: "petrol",
    transmission: "manual", seats: 4, sleeps: 2, length: 4.3, mileage: 15,
    facilities: ["pop_top", "bedding", "stove", "fridge", "charging", "bike_rack", "camping_gear", "pet_friendly"],
    rules: "Sand happens, but please shake out the bedding.",
    price: 3800, km: 300, extra: 10, deposit: 8000,
    colors: { sky: "#67e8f9", ground: "#fde68a", body: "#fb7185", accent: "#0e7490", mountains: "#0891b2" },
  },
  {
    host: hosts.arjun, title: "Ladakh-ready 4x4 Thar with Roof Tent",
    description: "For the adventurous. 4x4 with a hard-shell rooftop tent, compressor fridge and recovery gear. Inner Line Permit help included.",
    city: "Leh", state: "Ladakh", type: "4x4", make: "Mahindra", model: "Thar", year: 2023, fuel: "diesel",
    transmission: "automatic", seats: 4, sleeps: 2, length: 4.0, mileage: 10,
    facilities: ["pop_top", "bedding", "stove", "fridge", "heater", "inverter", "charging", "camping_gear", "cctv"],
    rules: "No off-roading in restricted zones.",
    price: 8200, km: 250, extra: 15, deposit: 25000,
    colors: { sky: "#c7d2fe", ground: "#d6d3d1", body: "#3f6212", accent: "#1c1917", mountains: "#78716c", sun: "#fef9c3" },
  },
];

const vanIds = vans.map((v, i) => {
  const vid = id(vanStmt.run(v.host, v.title, v.description, v.city, v.state, v.type, v.make, v.model, v.year, v.fuel,
    v.transmission, v.seats, v.sleeps, v.length, v.mileage, JSON.stringify(v.facilities), v.rules, v.price, v.km, v.extra, v.deposit));
  mediaStmt.run(vid, "image", scene(`van${i + 1}-outside`, v.colors), 0);
  mediaStmt.run(vid, "image", scene(`van${i + 1}-inside`, { ...v.colors, inside: true, body: "#fafaf9", accent: v.colors.accent }), 1);
  mediaStmt.run(vid, "image", scene(`van${i + 1}-camp`, { ...v.colors, sky: "#1e293b", sun: "#f1f5f9", mountains: "#334155", ground: "#3f3f46" }), 2);
  return vid;
});

// ---- bookings & reviews ----
const book = db.prepare(`INSERT INTO bookings (van_id, renter_id, start_date, end_date, guests, est_km, price_per_day, quoted_total, status)
  VALUES (?,?,?,?,?,?,?,?,?)`);
const review = db.prepare("INSERT INTO reviews (van_id, user_id, booking_id, rating, comment, created_at) VALUES (?,?,?,?,?,?)");

const past = [
  [0, renters.ananya, "2026-10-02", "2026-10-07", 5, "Spiti in October was magical and the heater was a lifesaver. Arjun shared great route tips."],
  [0, renters.rohan, "2026-06-10", "2026-06-14", 4, "Solid van, kitchen well stocked. The clutch takes getting used to on hairpins."],
  [1, renters.meera, "2026-08-15", "2026-08-19", 5, "Spotless, and the AC made the backwaters trip so comfortable with kids."],
  [2, renters.rohan, "2026-11-01", "2026-11-06", 5, "Like a hotel on wheels. Sunset at Sam dunes with a hot shower after!"],
  [3, renters.ananya, "2026-09-20", "2026-09-23", 4, "Perfect for two. Pop-top is cosy, parking was easy everywhere."],
];
for (const [vi, renter, s, e, rating, comment] of past) {
  const v = vans[vi];
  const days = Math.round((new Date(e) - new Date(s)) / 864e5);
  const b = id(book.run(vanIds[vi], renter, s, e, 2, v.km * days, v.price, v.price * days, "accepted"));
  review.run(vanIds[vi], renter, b, rating, comment, e + " 10:00:00");
}
// an open request waiting on a host
book.run(vanIds[0], renters.meera, "2026-12-20", "2026-12-26", 3, 1800, 7800, 7800 * 6 + (1800 - 1500) * 14, "requested");

// ---- a bargaining chat ----
const convo = id(db.prepare("INSERT INTO conversations (van_id, renter_id, host_id) VALUES (?,?,?)").run(vanIds[2], renters.meera, hosts.vikram));
const msg = db.prepare("INSERT INTO messages (conversation_id, sender_id, body, offer_price_per_day, offer_status, created_at) VALUES (?,?,?,?,?,?)");
msg.run(convo, renters.meera, "Hi Vikram! Planning a 7-day desert loop in January for 5 of us. Is the motorhome free from Jan 10?", null, null, "2026-11-28 09:10:00");
msg.run(convo, hosts.vikram, "Namaste Meera, yes it's free. Jan is peak season but happy to work something out for a week.", null, null, "2026-11-28 09:25:00");
msg.run(convo, renters.meera, "Would you do this for a 7-day booking?", 11500, "pending", "2026-11-28 09:31:00");

console.log(`Seeded ${Object.keys(hosts).length} hosts, ${Object.keys(renters).length} renters, ${vanIds.length} vans.`);
