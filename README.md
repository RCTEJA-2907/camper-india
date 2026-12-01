# Camper India (MVP)

A campervan rental marketplace for India. One app with two roles:

- **Renters** browse vans, see photos/videos, specs, facilities, sleeping capacity and reviews, get a live trip
  estimate (price per day + free km per day + extra km rate), message the host, **make a price offer**, book, and review.
- **Hosts** list vans (paste a YouTube/Instagram tour to auto-fill the listing), get a **suggested price**, upload
  photos and videos, accept or counter offers in chat, and accept or decline booking requests.

## Run it

Needs Node.js 22.13 or newer (uses the built-in `node:sqlite`, so no database to install).

```bash
npm install
npm run seed     # creates data/camper.db with demo hosts, renters, vans, reviews and a chat
npm run dev      # http://localhost:3000
```

Log in from `/login` with any demo account (Arjun / Priya / Vikram / Sara are hosts; Ananya / Rohan / Meera are
renters). Open two browsers (or a private window) to play both sides of a negotiation.

## Stack

Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS 4 · SQLite (`node:sqlite`).
One codebase serves both roles; it can later be wrapped as two mobile apps (React Native / Expo) on the same backend.

## Where things live

| Path | What |
| --- | --- |
| `lib/schema.sql` | Database tables: users, vans, van_media, bookings, reviews, conversations, messages |
| `lib/pricing.ts` | Suggested pricing rules and the trip estimate (base/day + km/day allowance + extra km) |
| `lib/facilities.ts` | The facilities list (and keywords used by auto-fill) |
| `lib/ai-listing.ts` | Video → listing draft. **Phase 1 stub**: reads the YouTube title + pasted caption with keyword rules |
| `app/actions.ts` | All writes: sign-up, create van + uploads, bookings, reviews, messages, offers |
| `app/host/vans/new/VanForm.tsx` | Host listing form with auto-fill and "Suggest a price" |
| `app/vans/[id]` | Van page with gallery, specs, facilities, reviews and booking widget |
| `app/messages` | Inbox and chat with price offers (accepted offer is used when the renter books) |

Uploads are stored in `data/uploads` and served by `app/api/uploads/[name]`.

## Not in this MVP (next steps)

- **AI phase 2**: transcript + video frames → Claude (vision) fills the same `ListingDraft` in `lib/ai-listing.ts`.
- Real auth (phone OTP), payments (Razorpay) and deposits, KYC / driving licence checks.
- Availability calendar and blocking double bookings.
- Real-time chat (currently polls every 4 s), notifications, maps.
- Postgres + cloud storage (S3/R2) for production.
