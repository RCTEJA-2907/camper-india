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

Log in from `/login` with Google, a WhatsApp code, or (in development) any demo account (Arjun / Priya / Vikram / Sara
are hosts; Ananya / Rohan / Meera are renters). Without keys in `.env`, Google and WhatsApp are simulated: the code is
shown on screen and printed in the server log. Open two browsers (or a private window) to play both sides. Demo dates are relative to today, so there is
always a trip on the road, upcoming trips, pending requests (two of them overlapping) and past trips.

Database scripts: `npm run db:generate` (new migration after editing `lib/db/schema.ts`), `npm run db:migrate`,
`npm run db:studio` (browse the data), `npm run seed` (reset demo data).

## Stack

Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS 4 · PostgreSQL with Drizzle ORM.
One codebase serves both roles; it can later be wrapped as two mobile apps (React Native / Expo) on the same backend.

## Sign-in

- **WhatsApp**: enter a mobile number, get a 6-digit code on WhatsApp. Known number → logged in; new number → `/signup`.
- **Google**: OpenID Connect with PKCE. Known Google account (or a demo/WhatsApp account with the same verified email)
  → logged in; otherwise `/signup`, which **requires adding and verifying a mobile number** before the account exists.
  If that number already has an account, Google is linked to it.
- `users.phone` is `NOT NULL UNIQUE`: no account exists without a verified phone.
- Sessions are random tokens in an httpOnly cookie, stored hashed in `sessions` (30 days). Codes are stored hashed in
  `otp_codes`: 10 minute expiry, 5 wrong tries, one resend per 30 s, 5 codes per number per hour.
- Code: `lib/auth/` (config, sessions, OTP, WhatsApp sender, Google), `app/login/`, `app/signup/`, `app/api/auth/google/`.

### Keys for production

| Key | Where to get it |
| --- | --- |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `APP_URL` | Your public URL, e.g. `https://camperindia.in` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud Console → OAuth consent screen (External), then Credentials → OAuth client ID → Web application. Authorized redirect URI: `$APP_URL/api/auth/google/callback` (add `http://localhost:3000/api/auth/google/callback` for local testing). |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Meta Business account (verified) → developers.facebook.com app with the WhatsApp product → API Setup gives the Phone number ID; create a System User in Business Settings with `whatsapp_business_messaging` permission for a permanent token. |
| `WHATSAPP_OTP_TEMPLATE` | WhatsApp Manager → Message templates → new template, category **Authentication**, "Copy code" button, language English. Name it `login_otp` or set this variable. |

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
| `app/actions.ts` | Writes: demo login, listings, blocking dates, booking status changes, reviews, messages, offers |
| `app/host/bookings`, `app/bookings/[id]`, `app/trips` | Booking management for hosts and renters |
| `app/host/vans/new/VanForm.tsx` | Host listing form with auto-fill and "Suggest a price" |
| `app/vans/[id]` | Van page with gallery, specs, facilities, reviews and booking widget |
| `app/messages` | Inbox and chat with price offers (accepted offer is used when the renter books) |

Uploads are stored in `data/uploads` and served by `app/api/uploads/[name]`.

## Not in this MVP (next steps)

- **AI phase 2**: transcript + video frames → Claude (vision) fills the same `ListingDraft` in `lib/ai-listing.ts`.
- SMS fallback for numbers without WhatsApp, changing your phone number from a profile page, per-IP rate limits.
- Payments (Razorpay) and deposits, KYC / driving licence checks.
- Real-time chat (currently polls every 4 s), notifications, maps.
- Cloud storage (S3/R2) for uploads in production (currently `data/uploads` on disk).
