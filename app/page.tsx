import Link from "next/link";
import { ArrowRight, CalendarDays, Caravan, PenLine, MapPin, Mountain, Palmtree, Search, Sun, Tent, Truck, Users, Waves, X } from "lucide-react";
import { listVans } from "@/lib/queries";
import { VAN_TYPES } from "@/lib/facilities";
import { VanCard } from "./components/VanCard";
import { CircuitCard } from "./components/CircuitCard";
import { StoryCard } from "./components/StoryCard";
import { currentUser } from "@/lib/auth";
import { listCircuits, listStories } from "@/lib/community";
import { listBuilders } from "@/lib/builder-queries";
import { BuilderCard } from "./components/BuilderCard";
import { fmtRange, todayIso } from "@/lib/dates";

export const dynamic = "force-dynamic";

const DESTINATIONS = [
  { city: "Manali", note: "Snow roads & pine camps", icon: Mountain, tone: "from-indigo-500 to-sky-400" },
  { city: "Goa", note: "Beach mornings", icon: Palmtree, tone: "from-fuchsia-500 to-orange-400" },
  { city: "Jaipur", note: "Forts & desert sunsets", icon: Sun, tone: "from-amber-500 to-rose-500" },
  { city: "Kochi", note: "Backwaters & spice hills", icon: Waves, tone: "from-teal-500 to-emerald-400" },
  { city: "Leh", note: "High passes, big skies", icon: Tent, tone: "from-blue-600 to-violet-500" },
];

const TYPE_ICON = { campervan: Caravan, motorhome: Truck, caravan: Caravan, "4x4": Mountain } as const;

export default async function Browse({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const today = todayIso();
  const datesValid = !!(sp.start && sp.end && sp.end > sp.start);
  const vans = await listVans({
    city: sp.city,
    sleeps: Number(sp.sleeps) || undefined,
    type: sp.type || undefined,
    start: datesValid ? sp.start : undefined,
    end: datesValid ? sp.end : undefined,
  });
  const user = await currentUser();
  const [circuits, stories, builders] = await Promise.all([listCircuits(user?.id), listStories({ limit: 3 }), listBuilders({ limit: 4, claimedOnly: true })]);
  const filtered = !!(sp.city || sp.sleeps || sp.type || sp.start);
  const withParam = (k: string, v: string) => {
    const q = new URLSearchParams(Object.entries(sp).filter(([, x]) => x) as [string, string][]);
    if (q.get(k) === v) q.delete(k); else q.set(k, v);
    const s = q.toString();
    return s ? `/?${s}#results` : "/#results";
  };

  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="bg-night relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden text-white sm:-mt-10">
        <HeroArt />
        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-12 sm:px-6 sm:pt-24 sm:pb-20">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 ring-1 ring-white/20 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> Campervans from real owners across India
          </p>
          <h1 className="max-w-3xl text-4xl leading-[1.02] font-extrabold sm:text-6xl lg:text-7xl">
            Your home on wheels, <span className="text-sunset">anywhere in India</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-white/75 sm:text-lg">
            Clear daily prices with free kilometres. Chat with the host and agree a deal before you book.
          </p>

          <form
            action="/#results"
            className="mt-9 grid gap-1 rounded-3xl bg-white p-2 text-stone-900 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)] sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr_auto] lg:items-center lg:rounded-full"
          >
            <Field icon={<MapPin className="h-4 w-4" />} label="Where" className="sm:col-span-2 lg:col-span-1">
              <input name="city" defaultValue={sp.city} placeholder="Manali, Goa, Kerala…" className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-stone-400" />
            </Field>
            <Field icon={<CalendarDays className="h-4 w-4" />} label="Pick-up">
              <input name="start" type="date" min={today} defaultValue={sp.start} aria-label="Pick-up date" className="w-full bg-transparent text-sm font-medium outline-none" />
            </Field>
            <Field icon={<CalendarDays className="h-4 w-4" />} label="Drop-off">
              <input name="end" type="date" min={today} defaultValue={sp.end} aria-label="Drop-off date" className="w-full bg-transparent text-sm font-medium outline-none" />
            </Field>
            <Field icon={<Users className="h-4 w-4" />} label="Travellers">
              <select name="sleeps" defaultValue={sp.sleeps ?? ""} className="w-full cursor-pointer bg-transparent text-sm font-medium outline-none">
                <option value="">Any group</option>
                {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Sleeps {n}+</option>)}
              </select>
            </Field>
            <Field icon={<Caravan className="h-4 w-4" />} label="Type">
              <select name="type" defaultValue={sp.type ?? ""} className="w-full cursor-pointer bg-transparent text-sm font-medium outline-none">
                <option value="">Any type</option>
                {VAN_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
              </select>
            </Field>
            <button className="bg-sunset flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 font-bold text-white transition hover:brightness-110 sm:col-span-2 lg:col-span-1 lg:w-14 lg:rounded-full lg:px-0">
              <Search className="h-5 w-5" strokeWidth={2.5} /><span className="lg:sr-only">Search</span>
            </button>
          </form>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/70">
            <span><b className="text-white">₹0</b> to message hosts</span>
            <span><b className="text-white">Free km</b> included every day</span>
            <span><b className="text-white">Bargain</b> right in the chat</span>
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className="space-y-5">
        <div>
          <p className="eyebrow">Where to next</p>
          <h2 className="section-title mt-1">Trending road trips</h2>
        </div>
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 [scrollbar-width:none]">
          {DESTINATIONS.map((d) => (
            <Link
              key={d.city}
              href={withParam("city", d.city)}
              className={`group relative flex h-40 w-44 shrink-0 snap-start flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-lg transition hover:-translate-y-1 sm:w-auto ${d.tone} ${
                sp.city?.toLowerCase() === d.city.toLowerCase() ? "ring-4 ring-ink-900 ring-offset-2" : ""
              }`}
            >
              <d.icon className="absolute -top-3 -right-3 h-28 w-28 opacity-20 transition group-hover:scale-110 group-hover:rotate-6" strokeWidth={1.5} />
              <p className="font-display text-2xl font-extrabold">{d.city}</p>
              <p className="text-sm text-white/85">{d.note}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Results */}
      <section id="results" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{filtered ? "Your search" : "All vans"}</p>
            <h2 className="section-title mt-1">
              {vans.length} van{vans.length === 1 ? "" : "s"} ready to roll
              {datesValid && <span className="font-sans text-base font-medium text-stone-500"> · {fmtRange(sp.start!, sp.end!)}</span>}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {VAN_TYPES.map((t) => {
              const Icon = TYPE_ICON[t.key];
              const on = sp.type === t.key;
              return (
                <Link key={t.key} href={withParam("type", t.key)} className={`chip ${on ? "!bg-ink-900 !text-white !ring-ink-900" : ""}`}>
                  <Icon className="h-4 w-4" /> {t.label}
                </Link>
              );
            })}
            {filtered && (
              <Link href="/" className="inline-flex items-center gap-1 px-2 text-sm font-semibold text-brand-600 hover:underline">
                <X className="h-4 w-4" /> Clear
              </Link>
            )}
          </div>
        </div>
        {vans.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 py-14 text-center">
            <Tent className="h-10 w-10 text-brand-500" />
            <p className="font-display text-xl font-bold">No vans match yet</p>
            <p className="text-stone-500">Try a nearby city or fewer filters.</p>
            <Link href="/" className="btn-outline mt-2">Show all vans</Link>
          </div>
        ) : (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vans.map((v) => <VanCard key={v.id} van={v} />)}
          </div>
        )}
      </section>

      {/* Circuits */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Campervan circuits</p>
            <h2 className="section-title mt-1">Complete India&apos;s great road trips</h2>
            <p className="mt-1 max-w-xl text-stone-600">Follow a route past famous places, check in at every stop and earn its badge.</p>
          </div>
          <Link href="/circuits" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:underline">All circuits <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="-mx-4 flex snap-x gap-5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0 [scrollbar-width:none]">
          {circuits.map((c) => (
            <div key={c.id} className="w-[290px] shrink-0 snap-start sm:w-[340px]"><CircuitCard c={c} /></div>
          ))}
        </div>
      </section>

      {/* Stories */}
      {stories.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Stories from the road</p>
              <h2 className="section-title mt-1">Real trips, real vans</h2>
            </div>
            <div className="flex items-center gap-4">
              <Link href={user ? "/stories/new" : "/login"} className="btn-outline"><PenLine className="h-4 w-4" /> Share your trip</Link>
              <Link href="/stories" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:underline">All stories <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {stories.map((s) => <StoryCard key={s.id} s={s} />)}
          </div>
        </section>
      )}

      {/* Builders */}
      {builders.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Campervan builders</p>
              <h2 className="section-title mt-1">Loved the trip? Get your own van built</h2>
              <p className="mt-1 max-w-xl text-stone-600">Workshops across India that convert Travellers, Wingers and pickups. See their builds and get free quotes.</p>
            </div>
            <Link href="/builders" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:underline">All builders <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {builders.map((b) => <BuilderCard key={b.id} b={b} />)}
          </div>
        </section>
      )}

      {/* Host CTA */}
      <section className="bg-sunset relative overflow-hidden rounded-3xl px-6 py-10 text-white sm:px-12 sm:py-14">
        <svg viewBox="0 0 400 200" className="absolute right-0 bottom-0 h-full opacity-20" aria-hidden>
          <path d="M0 200 L90 80 L150 140 L230 40 L320 150 L400 90 V200Z" fill="#fff" />
        </svg>
        <div className="relative max-w-xl space-y-3">
          <p className="text-xs font-bold tracking-[0.14em] uppercase opacity-80">For van owners</p>
          <h2 className="text-3xl font-extrabold sm:text-4xl">Your van earns while you&apos;re at work</h2>
          <p className="text-white/85">Paste a YouTube or Instagram tour and we fill in the listing for you. Get a suggested price in one tap.</p>
          <Link href="/host/vans/new" className="mt-2 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-ink-900 transition hover:bg-white/90">
            List your van
          </Link>
        </div>
      </section>
    </div>
  );
}

function Field({ icon, label, children, className = "" }: { icon: React.ReactNode; label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`group flex cursor-text items-center gap-3 rounded-2xl px-4 py-2.5 transition hover:bg-stone-100 lg:rounded-full lg:px-5 ${className}`}>
      <span className="text-brand-500">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-extrabold tracking-wide text-stone-900">{label}</span>
        {children}
      </span>
    </label>
  );
}

function HeroArt() {
  return (
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="hsun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb347" stopOpacity="0.9" />
          <stop offset="0.4" stopColor="#ff6a2b" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ff6a2b" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({ length: 60 }, (_, i) => (
        <circle key={i} cx={(i * 397) % 1440} cy={(i * 131) % 260} r={i % 3 === 0 ? 1.6 : 0.9} fill="#fff" opacity={0.25 + ((i * 7) % 10) / 20} />
      ))}
      <circle cx="1130" cy="330" r="260" fill="url(#hsun)" />
      <circle cx="1130" cy="330" r="70" fill="#ffb347" opacity="0.85" />
      <path d="M0 400 L160 250 L300 360 L470 210 L640 380 L820 240 L980 360 L1150 200 L1300 330 L1440 250 V520 H0Z" fill="#3a2a6b" opacity="0.65" />
      <path d="M0 450 L200 330 L380 430 L560 320 L760 440 L960 330 L1160 440 L1320 360 L1440 420 V520 H0Z" fill="#2a1f52" />
      <path d="M0 520 V480 Q360 440 720 478 T1440 470 V520Z" fill="#1d1833" />
    </svg>
  );
}
