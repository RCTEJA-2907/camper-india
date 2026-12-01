# Camper India (MVP)

A campervan rental marketplace for India. One app with two roles:

- **Renters** browse vans, see photos/videos, specs, facilities, sleeping capacity and reviews, get a live trip
  estimate (price per day + free km per day + extra km rate), message the host, **make a price offer**, book, and review.
- **Hosts** list vans (paste a YouTube/Instagram tour to auto-fill the listing), get a **suggested price**, upload
  photos and videos, accept or counter offers in chat, and accept or decline booking requests.

## Run it

Needs Node.js 20+ and PostgreSQL 14+.

```bash
npm install
cp .env.example .env          # DATABASE_URL, defaults to the local Docker database
docker compose up -d          # local Postgres 16 (or point DATABASE_URL at Neon / Supabase / RDS)
npm run setup                 # apply migrations + load demo data
npm run dev                   # http://localhost:3000
```

Log in from `/login` with any demo account (Arjun / Priya / Vikram / Sara are hosts; Ananya / Rohan / Meera are
renters). Open two browsers (or a private window) to play both sides. Demo dates are relative to today, so there is
always a trip on the road, upcoming trips, pending requests (two of them overlapping) and past trips.

Database scripts: `npm run db:generate` (new migration after editing `lib/db/schema.ts`), `npm run db:migrate`,
`npm run db:studio` (browse the data), `npm run seed` (reset demo data).

## Stack

Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS 4 · PostgreSQL with Drizzle ORM.
One codebase serves both roles; it can later be wrapped as two mobile apps (React Native / Expo) on the same backend.

## Availability and bookings

- Dates are `[pick-up, drop-off)`: the drop-off day is free for the next renter.
- Hosts block days on `/host/vans/:id/calendar` and set a minimum trip length.
- Renters pick dates on the van's calendar; booked and blocked days can't be selected. Search by dates only shows free vans.
- Lifecycle: `requested → confirmed → completed` (host enters km driven, final bill = days × price + extra km),
  or `declined` / `cancelled`. Every change is logged in `booking_events` and shown as a history on `/bookings/:id`.
- Accepting a request auto-declines other requests for the same days.
- Double bookings are impossible: a Postgres exclusion constraint (`bookings_no_overlap`) rejects overlapping
  confirmed bookings even if two accepts race.
- Reviews open once a trip is completed.

## Where things live

| Path | What |
| --- | --- |
| `lib/db/schema.ts`, `drizzle/` | Postgres tables and migrations |
| `lib/availability.ts` | Calendar data and "can these dates be booked?" checks |
| `lib/bookings.ts` | Booking lifecycle rules: who can accept / decline / cancel / complete / review, and when |
| `lib/pricing.ts` | Suggested pricing rules and the trip estimate (base/day + km/day allowance + extra km) |
| `lib/facilities.ts` | The facilities list (and keywords used by auto-fill) |
| `lib/ai-listing.ts` | Video → listing draft. **Phase 1 stub**: reads the YouTube title + pasted caption with keyword rules |
| `app/actions.ts` | All writes: sign-up, listings, blocking dates, booking status changes, reviews, messages, offers |
| `app/host/bookings`, `app/bookings/[id]`, `app/trips` | Booking management for hosts and renters |
| `app/host/vans/new/VanForm.tsx` | Host listing form with auto-fill and "Suggest a price" |
| `app/vans/[id]` | Van page with gallery, specs, facilities, reviews and booking widget |
| `app/messages` | Inbox and chat with price offers (accepted offer is used when the renter books) |

Uploads are stored in `data/uploads` and served by `app/api/uploads/[name]`.

## Not in this MVP (next steps)

- **AI phase 2**: transcript + video frames → Claude (vision) fills the same `ListingDraft` in `lib/ai-listing.ts`.
- Real auth (phone OTP), payments (Razorpay) and deposits, KYC / driving licence checks.
- Real-time chat (currently polls every 4 s), notifications, maps.
- Cloud storage (S3/R2) for uploads in production (currently `data/uploads` on disk).
