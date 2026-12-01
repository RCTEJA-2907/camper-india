import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { and, eq, notExists, sql } from "drizzle-orm";
import { getVan, agreedPrice } from "@/lib/queries";
import { db, schema } from "@/lib/db";
import { calendarFor } from "@/lib/availability";
import { addMonths, fmtDate, todayIso } from "@/lib/dates";
import { FACILITIES, FACILITY_GROUPS } from "@/lib/facilities";
import { inr } from "@/lib/pricing";
import { MediaItem } from "@/app/components/Media";
import { Stars } from "@/app/components/Stars";
import { startConversation } from "@/app/actions";
import { BookingWidget } from "./BookingWidget";

export const dynamic = "force-dynamic";

export default async function VanPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const data = await getVan(Number((await params).id));
  if (!data) notFound();
  const sp = await searchParams;
  const { van, hostName, media, reviews, rating } = data;
  const user = await currentUser();
  const isRenter = user?.role === "renter";
  const facilities = new Set(van.facilities);
  const today = todayIso();
  const ranges = (await calendarFor(van.id, today, addMonths(today, 13))).filter((r) => r.kind !== "requested");
  const [hero, ...rest] = media;

  const reviewable = isRenter
    ? await db
        .select({ id: schema.bookings.id, startDate: schema.bookings.startDate })
        .from(schema.bookings)
        .where(and(
          eq(schema.bookings.vanId, van.id),
          eq(schema.bookings.renterId, user!.id),
          eq(schema.bookings.status, "completed"),
          notExists(db.select({ x: sql`1` }).from(schema.reviews).where(eq(schema.reviews.bookingId, schema.bookings.id))),
        ))
    : [];

  const specs: [string, string | number | null][] = [
    ["Type", van.type],
    ["Make & model", [van.make, van.model].filter(Boolean).join(" ") || null],
    ["Year", van.year],
    ["Fuel", van.fuel],
    ["Transmission", van.transmission],
    ["Seats (travelling)", van.seats],
    ["Sleeps", van.sleeps],
    ["Length", van.lengthM ? `${van.lengthM} m` : null],
    ["Mileage", van.mileageKmpl ? `${van.mileageKmpl} km/l` : null],
    ["Minimum trip", van.minDays > 1 ? `${van.minDays} days` : null],
  ];

  return (
    <div className="space-y-8">
      {sp.created && (
        <p className="rounded-lg bg-forest-700/10 px-4 py-3 text-sm text-forest-800">Your van is live. This is how renters see it.</p>
      )}

      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-3xl font-extrabold">{van.title}</h1>
          {user?.id === van.hostId && (
            <a href={`/host/vans/${van.id}/calendar`} className="btn-outline">📅 Manage availability</a>
          )}
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-stone-500">
          <Stars rating={rating} count={reviews.length} /> · {van.city}{van.state && `, ${van.state}`} · Sleeps {van.sleeps} ·
          Hosted by {hostName}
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
              <p className="text-sm text-stone-500">Message {hostName} and make an offer. If they accept, that price is used when you book.</p>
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
              <a key={b.id} href={`/bookings/${b.id}#review`} className="card mb-4 block hover:bg-brand-50">
                How was your trip from {fmtDate(b.startDate)}? <span className="text-brand-600">Leave a review →</span>
              </a>
            ))}
            {reviews.length === 0 ? (
              <p className="text-stone-500">No reviews yet.</p>
            ) : (
              <ul className="space-y-4">
                {reviews.map((r) => (
                  <li key={r.id} className="border-b border-stone-200 pb-4">
                    <p className="font-semibold">{r.name} <span className="text-amber-500">{"★".repeat(r.rating)}</span></p>
                    <p className="text-xs text-stone-400">{fmtDate(r.createdAt.slice(0, 10), { month: "long", year: "numeric" })}</p>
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
            listedPrice={van.pricePerDay}
            agreedPrice={isRenter ? await agreedPrice(van, user!.id) : van.pricePerDay}
            kmPerDay={van.kmPerDay}
            extraKmRate={van.extraKmRate}
            deposit={van.deposit}
            seats={van.seats}
            minDays={van.minDays}
            ranges={ranges}
            today={today}
            canBook={isRenter}
          />
          <p className="mt-3 text-center text-xs text-stone-400">Listed at {inr(van.pricePerDay)}/day</p>
        </aside>
      </div>
    </div>
  );
}
