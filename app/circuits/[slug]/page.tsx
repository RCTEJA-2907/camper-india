import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Check, ExternalLink, Gauge, Lightbulb, MapPin, Mountain, Navigation, PartyPopper, PenLine, Sun, Tent, Trophy } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getCircuit, listStories, vansNearCircuit } from "@/lib/community";
import { placeKindLabel } from "@/lib/place-kinds";
import { addDays, fmtRange, todayIso } from "@/lib/dates";
import { followCircuit, toggleCheckin, unfollowCircuit } from "@/app/community-actions";
import { DIFFICULTY } from "@/app/components/CircuitCard";
import { PlaceKindIcon } from "@/app/components/PlaceKindIcon";
import { RouteMap } from "@/app/components/RouteMap";
import { StoryCard } from "@/app/components/StoryCard";
import { VanCard } from "@/app/components/VanCard";
import { SubmitButton } from "@/app/components/forms";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { GUIDES } from "@/lib/guides";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const c = await db.query.circuits.findFirst({ where: eq(schema.circuits.slug, (await params).slug) });
  if (!c) return {};
  const description = `${c.tagline}. ${c.days} days, ${c.distanceKm.toLocaleString("en-IN")} km from ${c.startCity} to ${c.endCity} by campervan. Best season: ${c.bestSeason}.`;
  return { title: `${c.title} by campervan: route and stops · Camper India`, description, alternates: { canonical: `/circuits/${c.slug}` } };
}

function mapsUrl(stops: { lat: number; lng: number }[]) {
  const ll = (p: { lat: number; lng: number }) => `${p.lat},${p.lng}`;
  const mid = stops.slice(1, -1);
  // Google Maps links take up to 9 waypoints; spread them along the route if there are more.
  const way = mid.length <= 9 ? mid : Array.from({ length: 9 }, (_, i) => mid[Math.round((i * (mid.length - 1)) / 8)]);
  const q = new URLSearchParams({ api: "1", origin: ll(stops[0]), destination: ll(stops[stops.length - 1]), travelmode: "driving" });
  if (way.length) q.set("waypoints", way.map(ll).join("|"));
  return `https://www.google.com/maps/dir/?${q}`;
}

export default async function CircuitPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const user = await currentUser();
  const data = await getCircuit(slug, user?.id);
  if (!data) notFound();
  const { circuit: c, stops } = data;
  const today = todayIso();
  const start = sp.start && sp.start >= today ? sp.start : undefined;
  const end = start ? addDays(start, c.days) : undefined;
  const first = stops[0]?.place;
  const [near, storiesHere] = await Promise.all([
    vansNearCircuit(c, first ? [first.lat, first.lng] : null, start && end ? { start, end } : undefined),
    listStories({ circuitId: c.id }),
  ]);
  const done = stops.filter((s) => s.checkedAt).length;
  const pct = stops.length ? Math.round((done / stops.length) * 100) : 0;
  const nextStop = stops.find((s) => !s.checkedAt);
  const guide = GUIDES.find((g) => g.circuitSlug === c.slug);

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className={`relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden bg-gradient-to-br text-white sm:-mt-10 ${c.tone}`}>
        {c.coverUrl && <img src={c.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/60 to-ink-900/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-900/85 via-ink-900/45 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 pt-24 pb-10 sm:px-6 sm:pt-40 sm:pb-14">
          <Link href="/circuits" className="text-sm font-semibold text-white/75 hover:text-white">← All circuits</Link>
          <p className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/25 backdrop-blur">{c.region}</span>
            {c.states.map((s) => <span key={s} className="rounded-full bg-white/15 px-3 py-1 ring-1 ring-white/25 backdrop-blur">{s}</span>)}
          </p>
          <h1 className="mt-3 max-w-4xl text-4xl leading-[1.02] font-extrabold sm:text-6xl">{c.title}</h1>
          <p className="mt-3 max-w-2xl text-white/85 sm:text-lg">{c.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-sm">
            <Stat icon={CalendarDays} label={`${c.days} days`} />
            <Stat icon={Gauge} label={`${c.distanceKm.toLocaleString("en-IN")} km`} />
            <Stat icon={MapPin} label={`${stops.length} stops · ${c.startCity} → ${c.endCity}`} />
            <Stat icon={Sun} label={c.bestSeason} />
            <Stat icon={Mountain} label={DIFFICULTY[c.difficulty]} />
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {!user ? (
              <Link href="/login" className="btn">Log in to follow this circuit</Link>
            ) : c.following ? (
              <form action={unfollowCircuit} className="flex items-center gap-3">
                <input type="hidden" name="slug" value={c.slug} />
                <span className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink-900">
                  <Check className="h-4 w-4 text-forest-600" /> Following · {done}/{stops.length} stops
                </span>
                <SubmitButton className="cursor-pointer text-sm font-semibold text-white/70 hover:text-white hover:underline" pendingText="Stopping…">Stop following</SubmitButton>
              </form>
            ) : (
              <form action={followCircuit}>
                <input type="hidden" name="slug" value={c.slug} />
                <SubmitButton pendingText="Following…">Follow this circuit</SubmitButton>
              </form>
            )}
            {first && (
              <a href={mapsUrl(stops.map((s) => s.place))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold ring-1 ring-white/30 backdrop-blur hover:bg-white/25">
                <Navigation className="h-4 w-4" /> Open route in Google Maps <ExternalLink className="h-3.5 w-3.5 opacity-70" />
              </a>
            )}
          </div>
        </div>
      </section>

      {sp.completed && c.completedAt && (
        <section className="bg-sunset relative overflow-hidden rounded-3xl p-6 text-white sm:p-8">
          <PartyPopper className="absolute -right-4 -bottom-6 h-40 w-40 opacity-20" />
          <div className="relative flex flex-wrap items-center gap-5">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-brand-600 shadow-lg"><Trophy className="h-8 w-8" /></span>
            <div className="flex-1">
              <p className="text-xs font-bold tracking-[0.14em] uppercase opacity-85">Circuit complete</p>
              <p className="text-2xl font-extrabold sm:text-3xl">You earned the {c.badgeName} badge!</p>
              <p className="text-white/85">Tell other travellers how it went. Your story helps the next person plan.</p>
            </div>
            <Link href={`/stories/new?circuit=${c.id}`} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-ink-900 hover:bg-white/90">
              <PenLine className="h-4 w-4" /> Write your story
            </Link>
          </div>
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        {/* Stops */}
        <section className="space-y-6">
          <div className="space-y-3">
            <p className="eyebrow">The route</p>
            <p className="max-w-2xl text-stone-700">{c.description}</p>
            {guide && (
              <Link href={`/${guide.slug}`} className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:underline">
                Read the full guide: where to park, permits and when to go →
              </Link>
            )}
          </div>
          <ol id="stops" className="relative scroll-mt-24 space-y-4 before:absolute before:top-6 before:bottom-6 before:left-[22px] before:w-0.5 before:bg-stone-200">
            {stops.map((s, i) => {
              const visited = !!s.checkedAt;
              return (
                <li key={s.stopId} id={`stop-${s.place.id}`} className="relative flex scroll-mt-28 gap-4">
                  <span
                    className={`relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-extrabold ring-4 ring-[#faf8f5] ${
                      visited ? "bg-forest-500 text-white" : "border-2 border-brand-400 bg-white text-brand-600"
                    }`}
                  >
                    {visited ? <Check className="h-5 w-5" strokeWidth={3} /> : i + 1}
                  </span>
                  <div className={`card flex-1 !p-4 sm:!p-5 ${nextStop?.stopId === s.stopId && c.following ? "!ring-2 !ring-brand-300" : ""}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-stone-500 uppercase">
                          <PlaceKindIcon kind={s.place.kind} className="h-3.5 w-3.5 text-brand-500" /> {placeKindLabel(s.place.kind)} · {s.place.state}
                        </p>
                        <h3 className="mt-1 text-lg leading-snug font-bold">{s.place.name}</h3>
                      </div>
                      {user ? (
                        <form action={toggleCheckin}>
                          <input type="hidden" name="slug" value={c.slug} />
                          <input type="hidden" name="placeId" value={s.place.id} />
                          <SubmitButton
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition ${
                              visited ? "bg-forest-50 text-forest-700 ring-1 ring-forest-100 hover:bg-forest-100" : "bg-ink-900 text-white hover:bg-ink-700"
                            }`}
                            title={visited ? "Undo check-in" : "Check in at this stop"}
                            pendingText={visited ? "Removing…" : "Checking in…"}
                          >
                            <Check className="h-4 w-4" /> {visited ? "Visited" : "I've been here"}
                          </SubmitButton>
                        </form>
                      ) : (
                        <Link href="/login" className="chip">Log in to check in</Link>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-stone-600">{s.place.blurb}</p>
                    {(s.note || s.place.campTip) && (
                      <div className="mt-3 space-y-1.5 text-sm">
                        {s.note && <p className="flex gap-2 text-stone-700"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{s.note}</p>}
                        {s.place.campTip && <p className="flex gap-2 text-stone-700"><Tent className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />{s.place.campTip}</p>}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <RouteMap stops={stops.map((s) => ({ id: s.place.id, name: s.place.name, lat: s.place.lat, lng: s.place.lng, done: !!s.checkedAt }))} />
          <div className="card space-y-3 !p-5">
            <div className="flex items-center gap-3">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-white shadow-md ${c.completedAt ? `bg-gradient-to-br ${c.tone}` : "bg-stone-300"}`}>
                <Trophy className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold tracking-wide text-stone-500 uppercase">Circuit badge</p>
                <p className="font-bold">{c.badgeName}</p>
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs font-bold">
                <span className="text-stone-600">{c.completedAt ? "Completed!" : user ? "Your progress" : "Check in at every stop to earn it"}</span>
                <span className="text-forest-700">{done} / {stops.length}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
                <div className="h-full rounded-full bg-gradient-to-r from-forest-500 to-forest-600 transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <p className="text-xs text-stone-500">{c.travellers} following · {c.finishers} finished</p>
          </div>
          {c.tips.length > 0 && (
            <div className="card space-y-3 !p-5">
              <p className="flex items-center gap-2 font-bold"><Lightbulb className="h-4 w-4 text-amber-500" /> Road tips</p>
              <ul className="space-y-2 text-sm text-stone-600">
                {c.tips.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />{t}</li>)}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Vans */}
      <section id="vans" className="scroll-mt-24 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Your ride</p>
            <h2 className="section-title mt-1">{near.close ? `Vans near ${c.startCity}` : `Nearest vans to ${c.startCity}`}</h2>
            <p className="mt-1 text-sm text-stone-500">
              {start && end ? `Free for ${c.days} days, ${fmtRange(start, end)}. ` : ""}
              Distances are as the crow flies from the start of the circuit.
            </p>
          </div>
          <form action={`/circuits/${c.slug}#vans`} className="flex items-end gap-2">
            <label>
              <span className="label">Start date</span>
              <input type="date" name="start" min={today} defaultValue={start} className="input" />
            </label>
            <button className="btn-dark">Check</button>
          </form>
        </div>
        {near.vans.length ? (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {near.vans.map((v) => (
              <div key={v.id} className="relative">
                <VanCard van={v} />
                {v.distanceKm !== null && (
                  <span className="absolute top-3 right-3 rounded-full bg-ink-900/85 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                    {v.distanceKm < 15 ? "At the start" : `${v.distanceKm} km away`}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="card py-10 text-center text-stone-500">No vans are free on those dates. Try another start date.</div>
        )}
        {!near.close && (
          <p className="text-sm text-stone-500">
            No vans listed near {c.startCity} yet. <Link href="/host/vans/new" className="font-semibold text-brand-600 hover:underline">Own a campervan there? List it.</Link>
          </p>
        )}
      </section>

      {/* Stories */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From the road</p>
            <h2 className="section-title mt-1">Stories from this circuit</h2>
          </div>
          <Link href={user ? `/stories/new?circuit=${c.id}` : "/login"} className="btn-outline"><PenLine className="h-4 w-4" /> Share your trip</Link>
        </div>
        {storiesHere.length ? (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {storiesHere.map((s) => <StoryCard key={s.id} s={s} />)}
          </div>
        ) : (
          <div className="card py-10 text-center text-stone-500">No stories yet. Be the first to write about this circuit.</div>
        )}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label }: { icon: typeof CalendarDays; label: string }) {
  return <span className="inline-flex items-center gap-1.5 font-semibold text-white/90"><Icon className="h-4 w-4 text-brand-300" />{label}</span>;
}
