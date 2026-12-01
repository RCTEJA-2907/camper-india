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
import { SectionGallery } from "./SectionGallery";
import { StoryCard } from "@/app/components/StoryCard";
import { listCircuits, listStories } from "@/lib/community";
import { cityCoords, haversineKm } from "@/lib/places";
import Link from "next/link";
import { Avatar } from "@/app/components/Avatar";
import { FacilityIcon } from "@/app/components/FacilityIcon";
import { BedDouble, CalendarDays, Route, Images, Cog, Fuel, Gauge, IndianRupee, MapPin, MessageCircle, ShieldCheck, Sparkles, Star } from "lucide-react";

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
  const vanAt = cityCoords(van.city);
  const [vanStories, allCircuits] = await Promise.all([listStories({ vanId: van.id, limit: 3 }), listCircuits()]);
  const circuitsNear = vanAt
    ? allCircuits
        .map((c) => ({ c, km: cityCoords(c.startCity) ? haversineKm(vanAt, cityCoords(c.startCity)!) : Infinity }))
        .filter((x) => x.km <= 450)
        .sort((a, b) => a.km - b.km)
    : [];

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

  const highlights: [React.ReactNode, string, string][] = [
    [<BedDouble key="b" className="h-5 w-5" />, `Sleeps ${van.sleeps}`, `${van.seats} seats while driving`],
    [<Cog key="c" className="h-5 w-5" />, cap(van.transmission), "Transmission"],
    [<Fuel key="f" className="h-5 w-5" />, cap(van.fuel), van.mileageKmpl ? `${van.mileageKmpl} km/l` : "Fuel"],
    [<Gauge key="g" className="h-5 w-5" />, `${van.kmPerDay} km/day`, "Included free"],
  ];

  return (
    <div className="space-y-10">
      {sp.created && (
        <p className="flex items-center gap-2 rounded-2xl bg-forest-50 px-5 py-4 text-sm font-semibold text-forest-800 ring-1 ring-forest-100">
          <Sparkles className="h-4 w-4" /> Your van is live. This is how renters see it.
        </p>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="max-w-3xl text-3xl leading-tight font-extrabold sm:text-5xl">{van.title}</h1>
          {user?.id === van.hostId && (
            <div className="flex flex-wrap gap-2">
              <a href={`/host/vans/${van.id}/photos`} className="btn-outline"><Images className="h-4 w-4" /> Edit photos</a>
              <a href={`/host/vans/${van.id}/calendar`} className="btn-outline"><CalendarDays className="h-4 w-4" /> Manage availability</a>
            </div>
          )}
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600">
          <a href="#reviews" className="underline-offset-4 hover:underline"><Stars rating={rating} count={reviews.length} /></a>
          <span className="text-stone-300">•</span>
          <span className="inline-flex items-center gap-1 font-semibold text-stone-800"><MapPin className="h-4 w-4" />{van.city}{van.state && `, ${van.state}`}</span>
          <span className="text-stone-300">•</span>
          <span className="capitalize">{van.type}</span>
        </p>
      </div>

      {media.length > 0 && (
        <div className={`grid gap-2 overflow-hidden rounded-3xl ${rest.length ? "md:grid-cols-4 md:grid-rows-2" : ""} md:h-[460px]`}>
          <MediaItem m={hero} className={`aspect-[4/3] h-full w-full md:aspect-auto ${rest.length ? "md:col-span-2 md:row-span-2" : ""}`} />
          {rest.slice(0, 4).map((m, i) => (
            <MediaItem
              key={m.id}
              m={m}
              className={`hidden h-full w-full md:block ${rest.length === 1 ? "md:col-span-2 md:row-span-2" : rest.length === 2 || (rest.length === 3 && i === 0) ? "md:col-span-2" : ""}`}
            />
          ))}
        </div>
      )}
      {rest.length > 0 && (
        <div className={`-mt-6 flex gap-2 overflow-x-auto pb-1 ${rest.length > 4 ? "" : "md:hidden"} [scrollbar-width:none]`}>
          {rest.map((m, i) => <MediaItem key={m.id} m={m} className={`h-28 w-40 shrink-0 rounded-xl ${i < 4 ? "md:hidden" : ""}`} />)}
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
        <div className="space-y-10">
          <section className="flex items-center gap-4 border-b border-stone-200 pb-8">
            <Avatar name={hostName} size="lg" />
            <div>
              <p className="font-display text-xl font-bold">Hosted by {hostName}</p>
              <p className="text-sm text-stone-500">{[van.make, van.model].filter(Boolean).join(" ")}{van.year ? ` · ${van.year}` : ""}</p>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {highlights.map(([icon, big, small]) => (
              <div key={small} className="rounded-2xl bg-white p-4 ring-1 ring-stone-900/[0.06]">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
                <p className="mt-3 font-bold">{big}</p>
                <p className="text-xs text-stone-500">{small}</p>
              </div>
            ))}
          </section>

          {van.description && (
            <section className="space-y-3">
              <h2 className="section-title">About this van</h2>
              <p className="text-[17px] leading-relaxed whitespace-pre-line text-stone-700">{van.description}</p>
            </section>
          )}

          {media.filter((m) => m.kind === "image").length > 1 && <SectionGallery media={media} />}

          <section className="space-y-4">
            <h2 className="section-title">What this van offers</h2>
            <div className="grid gap-6 sm:grid-cols-2">
              {FACILITY_GROUPS.map((g) => {
                const items = FACILITIES.filter((f) => f.group === g && facilities.has(f.key));
                if (!items.length) return null;
                return (
                  <div key={g}>
                    <h3 className="label">{g}</h3>
                    <ul className="space-y-2.5">
                      {items.map((f) => (
                        <li key={f.key} className="flex items-center gap-3 text-stone-800">
                          <span className="text-stone-500"><FacilityIcon k={f.key} /></span>{f.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="section-title">Vehicle specs</h2>
            <dl className="grid grid-cols-2 overflow-hidden rounded-2xl bg-white ring-1 ring-stone-900/[0.06] sm:grid-cols-3">
              {specs.filter(([, v]) => v !== null && v !== "").map(([k, v]) => (
                <div key={k} className="border-b border-r border-stone-100 p-4">
                  <dt className="text-xs text-stone-500">{k}</dt>
                  <dd className={`mt-0.5 font-bold ${/\d/.test(String(v)) ? "" : "capitalize"}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {van.rules && (
            <section className="space-y-3">
              <h2 className="section-title">House rules</h2>
              <p className="flex gap-3 rounded-2xl bg-amber-50 p-4 whitespace-pre-line text-amber-950 ring-1 ring-amber-100">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />{van.rules}
              </p>
            </section>
          )}

          <section className="bg-night relative overflow-hidden rounded-3xl p-6 text-white sm:p-8">
            <IndianRupee className="absolute -right-6 -bottom-8 h-40 w-40 text-white/5" />
            <div className="relative flex flex-wrap items-center justify-between gap-5">
              <div className="max-w-md">
                <p className="font-display text-2xl font-bold">Want a better price?</p>
                <p className="mt-1 text-sm text-white/70">Message {hostName} and make an offer. If they accept, that price is used when you book.</p>
              </div>
              {isRenter ? (
                <form action={startConversation}>
                  <input type="hidden" name="vanId" value={van.id} />
                  <button className="btn"><MessageCircle className="h-4 w-4" /> Message host</button>
                </form>
              ) : !user ? (
                <a href="/login" className="btn">Log in to message</a>
              ) : null}
            </div>
          </section>

          <section id="reviews" className="scroll-mt-24 space-y-5">
            <h2 className="section-title flex items-center gap-2">
              {rating ? <><Star className="h-6 w-6 fill-current" /> {rating.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? "" : "s"}</> : "Reviews"}
            </h2>
            {reviewable.map((b) => (
              <a key={b.id} href={`/bookings/${b.id}#review`} className="flex items-center justify-between gap-3 rounded-2xl bg-brand-50 p-5 ring-1 ring-brand-100 transition hover:bg-brand-100">
                <span>How was your trip from {fmtDate(b.startDate)}?</span><span className="font-bold text-brand-700">Leave a review →</span>
              </a>
            ))}
            {reviews.length === 0 ? (
              <p className="text-stone-500">No reviews yet.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {reviews.map((r) => (
                  <li key={r.id} className="card space-y-3 p-5">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.name} />
                      <div>
                        <p className="font-bold">{r.name}</p>
                        <p className="text-xs text-stone-500">{fmtDate(r.createdAt.slice(0, 10), { month: "long", year: "numeric" })}</p>
                      </div>
                    </div>
                    <p className="flex gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-current" : "text-stone-200"}`} />)}
                    </p>
                    {r.comment && <p className="text-stone-700">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {circuitsNear.length > 0 && (
            <section className="space-y-3">
              <h2 className="section-title">Circuits you can drive from here</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {circuitsNear.map(({ c, km }) => (
                  <Link key={c.id} href={`/circuits/${c.slug}`} className={`group relative flex min-h-28 items-end overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white ${c.tone}`}>
                    {c.coverUrl && <img src={c.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                    <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/10" />
                    <span className="relative">
                      <span className="flex items-center gap-1.5 font-bold"><Route className="h-4 w-4" />{c.title}</span>
                      <span className="text-xs text-white/80">{c.days} days · {c.stopCount} stops · starts {km < 15 ? "right here" : `${km} km away in ${c.startCity}`}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {vanStories.length > 0 && (
            <section className="space-y-4">
              <h2 className="section-title">Stories from trips in this van</h2>
              <div className="grid gap-6 sm:grid-cols-2">{vanStories.map((s) => <StoryCard key={s.id} s={s} />)}</div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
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

function cap(s: string | null) {
  return s ? s[0].toUpperCase() + s.slice(1) : "—";
}
