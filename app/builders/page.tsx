import Link from "next/link";
import { Hammer, MessageSquareQuote, Search, Sparkles, Wrench, X } from "lucide-react";
import { listBuilders } from "@/lib/builder-queries";
import { BASE_VEHICLES, BUILDER_SERVICES, vehicleShort } from "@/lib/builders";
import { BuilderCard } from "../components/BuilderCard";
import { BuilderCta, WorkshopArt } from "../components/BuilderCta";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Campervan builders in India · Camper India",
  description: "Find workshops that build campervans, motorhomes and overlanders across India, see their builds and get quotes.",
};

const POPULAR_SERVICES = ["full_build", "pop_top", "electrical", "overland", "motorhome", "rto"];

export default async function BuildersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const list = await listBuilders({ q: sp.q?.trim() || undefined, service: sp.service, vehicle: sp.vehicle });
  const filtered = !!(sp.q || sp.service || sp.vehicle);
  const href = (k: string, v: string | undefined) => {
    const q = new URLSearchParams(Object.entries({ ...sp, [k]: sp[k] === v ? undefined : v }).filter(([, x]) => x) as [string, string][]);
    return q.size ? `/builders?${q}#list` : "/builders#list";
  };

  return (
    <div className="space-y-12">
      <section className="bg-night relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden text-white sm:-mt-10">
        <WorkshopArt />
        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 ring-1 ring-white/20 backdrop-blur">
            <Hammer className="h-3.5 w-3.5 text-brand-300" /> Campervan builders across India
          </p>
          <h1 className="max-w-3xl text-4xl leading-[1.04] font-extrabold sm:text-6xl">
            Dreaming of your own van? <span className="text-sunset">Get it built.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-white/75 sm:text-lg">
            See real builds from workshops that convert Travellers, Wingers, pickups and buses. Tell them what you want and get quotes, free.
          </p>
          <form action="/builders#list" className="mt-8 flex max-w-xl items-center gap-1 rounded-full bg-white p-1.5 text-stone-900 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)]">
            <Search className="ml-3 h-5 w-5 shrink-0 text-brand-500" />
            <input name="q" defaultValue={sp.q} placeholder="City, state or workshop name" className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm font-medium outline-none placeholder:text-stone-400" />
            {sp.service && <input type="hidden" name="service" value={sp.service} />}
            {sp.vehicle && <input type="hidden" name="vehicle" value={sp.vehicle} />}
            <button className="bg-sunset cursor-pointer rounded-full px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110">Find builders</button>
          </form>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/70">
            <span><b className="text-white">Free</b> to request quotes</span>
            <span><b className="text-white">Compare</b> prices and build times</span>
            <span><b className="text-white">Chat</b> with the builder directly</span>
          </div>
        </div>
      </section>

      <section id="list" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{filtered ? "Your search" : "All builders"}</p>
            <h2 className="section-title mt-1">{list.length} builder{list.length === 1 ? "" : "s"} and caravan companies</h2>
            {list.some((b) => !b.claimed) && (
              <p className="mt-1 text-sm text-stone-500">Pages marked Unclaimed were started from public details and can&apos;t take quotes until the business claims them.</p>
            )}
          </div>
          {filtered && (
            <Link href="/builders#list" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><X className="h-4 w-4" /> Clear filters</Link>
          )}
        </div>
        <div className="space-y-3">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none]">
            {BUILDER_SERVICES.filter((s) => POPULAR_SERVICES.includes(s.key)).map((s) => (
              <Link key={s.key} href={href("service", s.key)} className={`chip shrink-0 ${sp.service === s.key ? "!bg-ink-900 !text-white !ring-ink-900" : ""}`}>
                <Wrench className="h-3.5 w-3.5" /> {s.label}
              </Link>
            ))}
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none]">
            {BASE_VEHICLES.filter((v) => v.key !== "other").map((v) => (
              <Link key={v.key} href={href("vehicle", v.key)} className={`chip shrink-0 text-xs ${sp.vehicle === v.key ? "!bg-ink-900 !text-white !ring-ink-900" : ""}`}>
                {vehicleShort(v.key)}
              </Link>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 py-14 text-center">
            <Hammer className="h-10 w-10 text-brand-500" />
            <p className="font-display text-xl font-bold">No builders match yet</p>
            <p className="text-stone-500">Try another city or fewer filters. New workshops join every week.</p>
            <Link href="/builders" className="btn-outline mt-2">Show all builders</Link>
          </div>
        ) : (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((b) => <BuilderCard key={b.id} b={b} />)}
          </div>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Search, t: "Pick a few builders", d: "Look through their builds, prices and the vehicles they work on." },
          { icon: MessageSquareQuote, t: "Tell them your plan", d: "Base vehicle, budget, beds, kitchen, solar: a two-minute form." },
          { icon: Sparkles, t: "Compare quotes", d: "Builders reply with a price and build time. Chat, then accept the one you like." },
        ].map((s, i) => (
          <div key={s.t} className="card">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-100 text-brand-700"><s.icon className="h-5 w-5" /></span>
            <p className="mt-4 text-xs font-bold text-stone-400">STEP {i + 1}</p>
            <p className="font-display text-lg font-bold">{s.t}</p>
            <p className="mt-1 text-sm text-stone-600">{s.d}</p>
          </div>
        ))}
      </section>

      <BuilderCta />
    </div>
  );
}
