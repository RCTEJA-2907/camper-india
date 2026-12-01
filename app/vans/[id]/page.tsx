import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getVan, agreedPrice } from "@/lib/queries";
import { all } from "@/lib/db";
import { FACILITIES, FACILITY_GROUPS, parseFacilities } from "@/lib/facilities";
import { inr } from "@/lib/pricing";
import { MediaItem } from "@/app/components/Media";
import { Stars } from "@/app/components/Stars";
import { startConversation, addReview } from "@/app/actions";
import { BookingWidget } from "./BookingWidget";

export const dynamic = "force-dynamic";

export default async function VanPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const data = getVan(Number((await params).id));
  if (!data) notFound();
  const sp = await searchParams;
  const { van, media, reviews, rating } = data;
  const user = await currentUser();
  const isRenter = user?.role === "renter";
  const facilities = new Set(parseFacilities(van.facilities));
  const [hero, ...rest] = media;

  const reviewable = isRenter
    ? all<{ id: number; start_date: string }>(
        `SELECT b.id, b.start_date FROM bookings b
         WHERE b.van_id = ? AND b.renter_id = ? AND b.status = 'accepted'
           AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = b.id)`,
        van.id, user!.id,
      )
    : [];

  const specs: [string, string | number | null][] = [
    ["Type", van.type],
    ["Make & model", [van.make, van.model].filter(Boolean).join(" ") || null],
    ["Year", van.year],
    ["Fuel", van.fuel],
    ["Transmission", van.transmission],
    ["Seats (travelling)", van.seats],
    ["Sleeps", van.sleeps],
    ["Length", van.length_m ? `${van.length_m} m` : null],
    ["Mileage", van.mileage_kmpl ? `${van.mileage_kmpl} km/l` : null],
  ];

  return (
    <div className="space-y-8">
      {sp.created && (
        <p className="rounded-lg bg-forest-700/10 px-4 py-3 text-sm text-forest-800">Your van is live. This is how renters see it.</p>
      )}
      {sp.error === "dates" && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Drop-off has to be after pick-up.</p>
      )}

      <div>
        <h1 className="text-3xl font-extrabold">{van.title}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-stone-500">
          <Stars rating={rating} count={reviews.length} /> · {van.city}{van.state && `, ${van.state}`} · Sleeps {van.sleeps} ·
          Hosted by {van.host_name}
        </p>
      </div>

      {media.length > 0 && (
        <div className={`grid gap-2 overflow-hidden rounded-2xl ${rest.length ? "md:grid-cols-3" : ""}`}>
          <MediaItem m={hero} className={`aspect-video h-full w-full ${rest.length ? "md:col-span-2 md:row-span-2" : ""}`} />
          {rest.slice(0, 2).map((m) => <MediaItem key={m.id} m={m} className="aspect-video h-full w-full" />)}
        </div>
      )}
      {rest.length > 2 && (
        <div className="flex gap-2 overflow-x-auto">
          {rest.slice(2).map((m) => <MediaItem key={m.id} m={m} className="h-32 w-52 shrink-0 rounded-lg" />)}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {van.description && (
            <section>
              <h2 className="mb-2 text-lg font-bold">About this van</h2>
              <p className="whitespace-pre-line text-stone-700">{van.description}</p>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-lg font-bold">Vehicle specs</h2>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {specs.filter(([, v]) => v !== null && v !== "").map(([k, v]) => (
                <div key={k} className="rounded-lg bg-white p-3 ring-1 ring-stone-200">
                  <dt className="text-xs text-stone-500">{k}</dt>
                  <dd className={`font-semibold ${/\d/.test(String(v)) ? "" : "capitalize"}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold">Facilities</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {FACILITY_GROUPS.map((g) => {
                const items = FACILITIES.filter((f) => f.group === g && facilities.has(f.key));
                if (!items.length) return null;
                return (
                  <div key={g}>
                    <h3 className="text-sm font-semibold text-stone-500">{g}</h3>
                    <ul className="mt-1 space-y-1">
                      {items.map((f) => <li key={f.key}>✓ {f.label}</li>)}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>

          {van.rules && (
            <section>
              <h2 className="mb-2 text-lg font-bold">House rules</h2>
              <p className="whitespace-pre-line text-stone-700">{van.rules}</p>
            </section>
          )}

          <section className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">Want a better price or have questions?</p>
              <p className="text-sm text-stone-500">Message {van.host_name} and make an offer. If they accept, that price is used when you book.</p>
            </div>
            {isRenter ? (
              <form action={startConversation}>
                <input type="hidden" name="vanId" value={van.id} />
                <button className="btn-outline">Message host</button>
              </form>
            ) : !user ? (
              <a href="/login" className="btn-outline">Log in to message</a>
            ) : null}
          </section>

          <section id="reviews">
            <h2 className="mb-3 text-lg font-bold">
              Reviews {rating && <span className="font-normal text-stone-500">· ★ {rating.toFixed(1)} from {reviews.length}</span>}
            </h2>
            {reviewable.map((b) => (
              <form key={b.id} action={addReview} className="card mb-4 space-y-3">
                <input type="hidden" name="bookingId" value={b.id} />
                <p className="font-semibold">How was your trip from {b.start_date}?</p>
                <select name="rating" defaultValue="5" className="input w-40">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
                </select>
                <textarea name="comment" rows={3} placeholder="What did you love? Anything the next traveller should know?" className="input" />
                <button className="btn">Post review</button>
              </form>
            ))}
            {reviews.length === 0 ? (
              <p className="text-stone-500">No reviews yet.</p>
            ) : (
              <ul className="space-y-4">
                {reviews.map((r) => (
                  <li key={r.id} className="border-b border-stone-200 pb-4">
                    <p className="font-semibold">{r.name} <span className="text-amber-500">{"★".repeat(r.rating)}</span></p>
                    <p className="text-xs text-stone-400">{r.created_at.slice(0, 10)}</p>
                    {r.comment && <p className="mt-1 text-stone-700">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <BookingWidget
            vanId={van.id}
            listedPrice={van.price_per_day}
            agreedPrice={isRenter ? agreedPrice(van, user!.id) : van.price_per_day}
            kmPerDay={van.km_per_day}
            extraKmRate={van.extra_km_rate}
            deposit={van.deposit}
            sleeps={van.sleeps}
            canBook={isRenter}
          />
          <p className="mt-3 text-center text-xs text-stone-400">Listed at {inr(van.price_per_day)}/day</p>
        </aside>
      </div>
    </div>
  );
}
