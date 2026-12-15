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
import { BadgeCheck, BedDouble, CalendarDays, Hammer, MessageSquareQuote, Route, Images, Cog, Fuel, Gauge, IndianRupee, MapPin, MessageCircle, ShieldCheck, Star } from "lucide-react";
import { SubmitButton } from "@/app/components/forms";
import { HiddenNotice } from "@/app/components/HiddenNotice";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return {};
  const v = await db.query.vans.findFirst({ where: eq(schema.vans.id, id) });
  if (!v || v.hiddenAt) return {};
  const what = v.forRent ? `${v.type} for rent in ${v.city}` : `${v.type} in ${v.city}`;
  const price = v.forRent ? ` From ${inr(v.pricePerDay)}/day with ${v.kmPerDay} free km a day.` : "";
  return {
    title: `${v.title}, ${what} · Camper India`,
    description: `Sleeps ${v.sleeps}, seats ${v.seats}.${price} ${v.description}`.slice(0, 160),
    alternates: { canonical: `/vans/${v.id}` },
  };
}

export default async function VanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const data = await getVan(Number((await params).id));
  if (!data) notFound();
  const { van, hostName, builder, builderOwnerId, media, reviews, rating } = data;
  const user = await currentUser();
  // Hidden by the team: only the host, the builder who listed it, and admins can still open it.
  const admin = await isAdmin();
  const owner = !!user && (user.id === van.hostId || user.id === builderOwnerId);
  if (van.hiddenAt && !owner && !admin) notFound();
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
    van.forRent
      ? [<Gauge key="g" className="h-5 w-5" />, `${van.kmPerDay} km/day`, "Included free"]
      : [<Hammer key="g" className="h-5 w-5" />, van.year ? String(van.year) : "Custom", "Build"],
  ];
  const quoteHref = builder?.ownerId ? `/builders/${builder.slug}/quote?van=${van.id}` : null;

  return (
    <div className="space-y-10">
      {van.hiddenAt && <HiddenNotice what="van" reason={van.hiddenReason} admin={!owner} />}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="max-w-3xl text-3xl leading-tight font-extrabold sm:text-5xl">{van.title}</h1>
          {user?.id === van.hostId && (
            <div className="flex flex-wrap gap-2">
              <a href={`/host/vans/${van.id}/photos`} className="btn-outline"><Images className="h-4 w-4" /> Edit photos</a>
              {van.forRent && <a href={`/host/vans/${van.id}/calendar`} className="btn-outline"><CalendarDays className="h-4 w-4" /> Manage availability</a>}
            </div>
          )}
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600">
          <a href="#reviews" className="underline-offset-4 hover:underline"><Stars rating={rating} count={reviews.length} /></a>
          <span className="text-stone-300">•</span>
          <span className="inline-flex items-center gap-1 font-semibold text-stone-800"><MapPin className="h-4 w-4" />{van.city}{van.state && `, ${van.state}`}</span>
          <span className="text-stone-300">•</span>
          <span className="capitalize">{van.type}</span>
          {builder && (
            <>
              <span className="text-stone-300">•</span>
              <Link href={`/builders/${builder.slug}`} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"><Hammer className="h-4 w-4" />Built by {builder.name}</Link>
            </>
          )}
          {!van.forRent && <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-bold text-violet-700 ring-1 ring-violet-100">Showcase build · not for rent</span>}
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
          <section className="flex flex-wrap items-center gap-4 border-b border-stone-200 pb-8">
            {van.forRent || !builder ? (
              <>
                <Avatar name={hostName} size="lg" />
                <div className="flex-1">
                  <p className="font-display text-xl font-bold">Hosted by {hostName}</p>
                  <p className="text-sm text-stone-500">{[van.make, van.model].filter(Boolean).join(" ")}{van.year ? ` · ${van.year}` : ""}</p>
                </div>
              </>
            ) : (
              <>
                <span className="grid h-14 w-14 place-items-center rounded-full bg-ink-900 text-white"><Hammer className="h-6 w-6" /></span>
                <div className="flex-1">
                  <p className="font-display text-xl font-bold">Built by <Link href={`/builders/${builder.slug}`} className="hover:text-brand-600">{builder.name}</Link></p>
                  <p className="text-sm text-stone-500">{[van.make, van.model].filter(Boolean).join(" ")}{van.year ? ` · ${van.year}` : ""} · {builder.city}</p>
                </div>
              </>
            )}
            {builder && van.forRent && (
              <Link href={`/builders/${builder.slug}`} className="inline-flex items-center gap-2 rounded-2xl bg-stone-50 px-3 py-2 text-sm ring-1 ring-stone-200 transition hover:ring-stone-900">
                <Hammer className="h-4 w-4 text-brand-500" /> <span>Built by <b>{builder.name}</b></span>
                {builder.verified && <BadgeCheck className="h-4 w-4 text-forest-600" />}
              </Link>
            )}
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

          {van.forRent && <section className="bg-night relative overflow-hidden rounded-3xl p-6 text-white sm:p-8">
            <IndianRupee className="absolute -right-6 -bottom-8 h-40 w-40 text-white/5" />
            <div className="relative flex flex-wrap items-center justify-between gap-5">
              <div className="max-w-md">
                <p className="font-display text-2xl font-bold">Want a better price?</p>
                <p className="mt-1 text-sm text-white/70">Message {hostName} and make an offer. If they accept, that price is used when you book.</p>
              </div>
              {isRenter ? (
                <form action={startConversation}>
                  <input type="hidden" name="vanId" value={van.id} />
                  <SubmitButton pendingText="Opening chat…"><MessageCircle className="h-4 w-4" /> Message host</SubmitButton>
                </form>
              ) : !user ? (
                <a href="/login" className="btn">Log in to message</a>
              ) : null}
            </div>
          </section>}

          {(van.forRent || reviews.length > 0) && <section id="reviews" className="scroll-mt-24 space-y-5">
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
          </section>}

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

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {!van.forRent ? (
            <div className="card space-y-4">
              <p className="eyebrow">Showcase build</p>
              <p className="font-display text-2xl font-extrabold leading-tight">Want a van like this?</p>
              <p className="text-sm text-stone-600">
                This one isn&apos;t up for rent. {builder ? <>{builder.name} can build you one like it, on your vehicle or one they source.</> : null}
              </p>
              {builder && user?.id !== builder.ownerId && quoteHref && (
                <Link href={quoteHref} className="btn w-full py-3"><MessageSquareQuote className="h-5 w-5" /> Get a quote for one like this</Link>
              )}
              {builder && <Link href={`/builders/${builder.slug}`} className="btn-outline w-full">See {builder.name}&apos;s other builds</Link>}
            </div>
          ) : (<>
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
          <p className="text-center text-xs text-stone-400">Listed at {inr(van.pricePerDay)}/day</p>
          {builder && quoteHref && user?.id !== builder.ownerId && (
            <Link href={quoteHref} className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-stone-900/[0.06] transition hover:ring-stone-900">
              <MessageSquareQuote className="h-5 w-5 shrink-0 text-brand-500" />
              <span>Love this van? <b>Get a quote from {builder.name}</b> to build your own.</span>
            </Link>
          )}
          </>)}
        </aside>
      </div>
    </div>
  );
}

function cap(s: string | null) {
  return s ? s[0].toUpperCase() + s.slice(1) : "—";
}
