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

## Deploy

Docker image on Railway, Postgres on Neon, uploads on Cloudflare R2. Step by step: [DEPLOY.md](DEPLOY.md). Health check: `/api/health`.

## Stack

Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS 4 · PostgreSQL with Drizzle ORM.
One codebase serves both roles; it can later be wrapped as two mobile apps (React Native / Expo) on the same backend.

## Sign-in

- **WhatsApp**: enter a mobile number, get a 6-digit code on WhatsApp. Known number → logged in; new number → `/signup`.
- **Google**: OpenID Connect with PKCE. Known Google account (or a demo/WhatsApp account with the same verified email)
  → logged in; otherwise `/signup`, which **requires adding and verifying a mobile number** before the account exists.
  If that number already has an account, Google is linked to it.
- `users.phone` is `UNIQUE` and holds verified numbers only.
- **Phone verification switch** (`PHONE_VERIFICATION=on|off`): unset means on whenever WhatsApp codes work, and off in production until the WhatsApp keys are added. While it's off, Google sign-ups skip verification and may type a number, which is saved in `users.unverified_phone` and never used to sign in. Adding the WhatsApp keys turns verification back on for new sign-ups.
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

## AI listing builder (video → listing)

A host uploads a walkaround video or pastes a YouTube / Instagram link on `/host/vans/new`. The app:

1. **Gets the video.** Uploads stream to `data/uploads`. Links are downloaded with [yt-dlp](https://github.com/yt-dlp/yt-dlp),
   which also gives the title, caption and any subtitles. yt-dlp is used from `PATH` if installed, otherwise the
   standalone binary is downloaded into `data/bin` on first use. Instagram reels sometimes need a logged-in browser:
   set `YTDLP_COOKIES_FROM_BROWSER=chrome`. If a link can't be downloaded, the host is asked to upload the file.
2. **Cuts 8 to 20 frames** with ffmpeg (bundled via `ffmpeg-static`), evenly through the first 10 minutes.
3. **Gets the voice-over**: the video's captions, or speech-to-text of the audio when `OPENAI_API_KEY` (or any
   OpenAI-compatible `TRANSCRIBE_*` endpoint) is set. Claude doesn't take audio directly.
4. **Claude watches the frames** and reads the title, caption and transcript (`claude-opus-5-5`, structured JSON output)
   and fills every field: type, make, model, year, fuel, transmission, seats, sleeping spots, length, mileage,
   facilities, house rules, pick-up city. It writes the title, a 120-180 word description and highlights, picks
   the best 1-3 frames of each part of the van (exterior, cabin, living, sleeping, kitchen, bathroom, storage, power,
   outdoor) as captioned listing photos, and says where each detail came from (frame + timestamp, or a quote) with a
   confidence level, plus questions the video can't answer.
5. **The host reviews.** Filled fields are marked AI (and "Check" when inferred), the evidence and questions are shown,
   frames can be kept or dropped as photos, and publishing needs a tick that the details were checked.

Without `ANTHROPIC_API_KEY` it runs in **demo mode**: same flow and real frames, but the draft comes from keywords in the
text. `AI_MOCK=1` forces demo mode even with a key. A typical run sends ~15 frames (~15k input tokens), about ₹8-10 per
video on Claude Opus 5.5; set `ANTHROPIC_MODEL=claude-sonnet-5-5` to halve that.

Code: `lib/ai/analyze.ts` (pipeline), `lib/ai/media.ts` (yt-dlp, ffmpeg), `lib/ai/claude.ts` (prompt + schema),
`lib/ai/transcribe.ts`, `app/api/ai/`, `app/host/vans/new/AiBuilder.tsx` (intake, progress, review).

| Key | Needed for | Where to get it |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Real AI (otherwise demo mode) | console.anthropic.com → API keys. Add billing credit. |
| `OPENAI_API_KEY` | Optional: voice-over of uploads and reels without captions | platform.openai.com → API keys (Whisper). |

### Photos by section

Every photo has a `section` (keys in `lib/sections.ts`) and a `caption` on `van_media`. The van page has a
"Look around the van" gallery with a tab per section. Hosts retag, caption, reorder the cover, remove or add photos
into a section on `/host/vans/:id/photos` (linked from the dashboard and the van page).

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

## Community: circuits and stories

- **Campervan circuits** (`/circuits`): curated road trips made of famous places. Five are seeded: Spiti Valley
  Loop, Konkan Coast Road, Rajasthan Heritage Trail, Kerala Backwaters & Hills, and Northeast Hills (Meghalaya
  to Tawang). Each has stops with tips and where to park overnight, road tips, a route map drawn from the stops'
  coordinates, an "Open route in Google Maps" link, and the vans listed nearest its start (with a date check).
- **Following and badges**: anyone signed in can follow a circuit and tap "I've been here" at each stop.
  Check-ins belong to the *place*, so a place on two circuits counts for both. Finishing every stop earns the
  circuit's badge; there are also general badges (first stop, storyteller, road filmmaker, 10 places, 5 states,
  3 circuits). Badges are computed from activity (`lib/badges.ts`), never stored. Profiles at `/travellers/:id`.
- **Stories** (`/stories`): trip write-ups with a cover photo, featured YouTube videos, and an optional circuit
  and van. The body is plain text: blank lines split paragraphs, `## ` starts a heading, and a YouTube link alone
  on a line becomes an embedded video. Only the 11-character video id is stored, and embeds use
  youtube-nocookie.com. Readers can "cheer" a story. Stories show up on their circuit, on the van's page, and on
  the home page; completed bookings prompt the renter to write one.
- **Places are the building block**: `places` holds every point on the map (kind = pass, lake, fort, beach…).
  Campsites, fuel stops and van-friendly parking can be added later as new kinds of place without changing circuits.
- Distances to vans are as the crow flies, from a small city table in `lib/places.ts`. Add a city there when a
  host lists a van somewhere new.

## Builders and quotes

- **Directory** (`/builders`): campervan builders (workshops that convert vans) with photos, YouTube build tours,
  services, base vehicles, price range and build time. Filter by city, service or vehicle. Profiles at `/builders/:slug`.
- **Join** (`/builders/join`, the link for builder outreach): a pitch page; "List my workshop" goes through
  login/sign-up (the "Build vans" option is pre-picked) and back to the profile form. Any account can own one
  workshop (`builders.owner_id`), so a host who also builds keeps their host role.
- **Quotes**: `/builders/:slug/quote` sends a request (base vehicle, budget, beds, timeline, details). Builder and
  customer then talk at `/quotes/:id`; the builder can attach a price and weeks (status new → quoted), the customer
  accepts or declines, either side can close. Phone numbers are swapped once a quote is accepted.
  Builders see requests on `/workshop` (nav badge for unread); customers on `/quotes`.
- **Builders' vans**: builders add vans they built through the normal listing flow (`/host/vans/new`, with the
  AI video builder), each with its own `/vans/:id` page. `vans.builder_id` credits the workshop; `vans.for_rent = false`
  makes it a showcase build (hidden from rental search, no booking widget, "Get a quote for one like this" instead).
  Hosts can credit a builder when they list a van. Hosts and builders both pass `requireHost()`.
- Not built yet: WhatsApp/email alerts for new requests (needs a Meta template), admin tool to tick `verified`.
- `/api/auth/next?to=/path` remembers a page and sends people to log in; after login they land back there.

## Where things live

| Path | What |
| --- | --- |
| `lib/db/schema.ts`, `drizzle/` | Postgres tables and migrations |
| `lib/storage.ts` | Upload storage: local folder in dev, S3 / R2 bucket in production |
| `lib/availability.ts` | Calendar data and "can these dates be booked?" checks |
| `lib/bookings.ts` | Booking lifecycle rules: who can accept / decline / cancel / complete / review, and when |
| `lib/pricing.ts` | Suggested pricing rules and the trip estimate (base/day + km/day allowance + extra km) |
| `lib/facilities.ts` | The facilities list (and keywords used by demo mode) |
| `lib/ai-listing.ts`, `lib/ai/` | Video → listing draft (see "AI listing builder") |
| `app/actions.ts` | Writes: demo login, listings, blocking dates, booking status changes, reviews, messages, offers |
| `app/host/bookings`, `app/bookings/[id]`, `app/trips` | Booking management for hosts and renters |
| `app/host/vans/new/VanForm.tsx` | Host listing form with the AI builder, review marks and "Suggest a price" |
| `app/vans/[id]` | Van page with gallery, specs, facilities, reviews and booking widget |
| `lib/community.ts`, `app/community-actions.ts` | Circuits, check-ins, badges, stories: queries and writes |
| `scripts/circuits-data.ts`, `scripts/stories-data.ts` | Seeded circuits, places and sample stories |
| `lib/builders.ts`, `lib/builder-queries.ts`, `app/builder-actions.ts` | Builder services/vehicles, queries, profile and quote actions |
| `scripts/builders-data.ts` | Seeded (made-up) builders; demo builder logins appear on /login |
| `app/messages` | Inbox and chat with price offers (accepted offer is used when the renter books) |

Uploads are stored in `data/uploads` and served by `app/api/uploads/[name]`.

## Not in this MVP (next steps)

- AI builder: clean up frames the host didn't keep, run analysis as a background job for very long videos.
- SMS fallback for numbers without WhatsApp, changing your phone number from a profile page, per-IP rate limits.
- Payments (Razorpay) and deposits, KYC / driving licence checks.
- Real-time chat (currently polls every 4 s), notifications, maps.
- Cloud storage (S3/R2) for uploads in production (currently `data/uploads` on disk).
