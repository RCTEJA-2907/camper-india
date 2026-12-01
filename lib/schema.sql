-- Camper India schema (SQLite). Shared by the app and scripts/seed.mjs.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('renter','host')),
  city TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  host_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,              -- campervan | motorhome | caravan | 4x4
  make TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  year INTEGER,
  fuel TEXT NOT NULL DEFAULT 'diesel',
  transmission TEXT NOT NULL DEFAULT 'manual',
  seats INTEGER NOT NULL DEFAULT 4,
  sleeps INTEGER NOT NULL DEFAULT 2,
  length_m REAL,
  mileage_kmpl REAL,
  facilities TEXT NOT NULL DEFAULT '[]', -- JSON array of facility keys (lib/facilities.ts)
  rules TEXT NOT NULL DEFAULT '',
  price_per_day INTEGER NOT NULL,  -- INR
  km_per_day INTEGER NOT NULL,     -- free km included per day
  extra_km_rate INTEGER NOT NULL,  -- INR per km beyond allowance
  deposit INTEGER NOT NULL DEFAULT 0,
  source_video_url TEXT,           -- YouTube / Instagram link the listing was built from
  ai_draft TEXT,                   -- JSON of the AI auto-fill result, kept for later review
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS van_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  van_id INTEGER NOT NULL REFERENCES vans(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image','video','embed')),
  url TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  van_id INTEGER NOT NULL REFERENCES vans(id),
  renter_id INTEGER NOT NULL REFERENCES users(id),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  guests INTEGER NOT NULL,
  est_km INTEGER NOT NULL,
  price_per_day INTEGER NOT NULL,  -- listed price, or the price agreed in chat
  quoted_total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','accepted','declined','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  van_id INTEGER NOT NULL REFERENCES vans(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  booking_id INTEGER REFERENCES bookings(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  van_id INTEGER NOT NULL REFERENCES vans(id),
  renter_id INTEGER NOT NULL REFERENCES users(id),
  host_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (van_id, renter_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id),
  body TEXT NOT NULL DEFAULT '',
  offer_price_per_day INTEGER,     -- set when the message is a price offer
  offer_status TEXT CHECK (offer_status IN ('pending','accepted','declined')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
