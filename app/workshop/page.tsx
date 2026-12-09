import Link from "next/link";
import { redirect } from "next/navigation";
import { BellRing, CalendarCheck, CalendarDays, CheckCircle2, Eye, Images, Inbox, MessageSquareQuote, PencilLine, Plus, Send, Sparkles } from "lucide-react";
import { listVans } from "@/lib/queries";
import { BuildVanCard } from "../components/BuildVanCard";
import { requireUser } from "@/lib/auth";
import { authConfig } from "@/lib/auth/config";
import { builderMediaOf, builderOf, isUnread, listQuotes } from "@/lib/builder-queries";
import { QuoteList } from "../quotes/QuoteList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your workshop · Camper India" };

export default async function Workshop({ searchParams }: { searchParams: Promise<{ welcome?: string; saved?: string }> }) {
  const user = await requireUser(undefined, "/workshop");
  const b = await builderOf(user.id);
  if (!b) redirect("/builders/join");
  const sp = await searchParams;
  const [quotes, media, vans] = await Promise.all([listQuotes({ builderId: b.id }), builderMediaOf(b.id), listVans({ builderId: b.id })]);
  const ownVans = vans.filter((v) => v.hostId === user.id);
  const waiting = quotes.filter((r) => r.quote.status === "new");
  const open = quotes.filter((r) => r.quote.status === "quoted");
  const won = quotes.filter((r) => r.quote.status === "accepted");
  const unread = quotes.filter((r) => isUnread(r.quote, "builder")).length;
  const host = new URL(authConfig.appUrl).host;
  const publicUrl = `${host}/builders/${b.slug}`;

  // What would make the profile pull in more requests.
  const todo = [
    !vans.length && { t: "Add a van you built", d: "Each build gets its own page with photos and video." },
    !media.length && !b.coverUrl && { t: "Add photos of your builds", d: "Profiles with photos get far more requests." },
    !b.priceFrom && { t: "Add a price range", d: "People skip builders who only say “ask for price”." },
    !b.about && { t: "Write about your workshop", d: "How a build works with you, deposits, warranty." },
    !b.baseVehicles.length && { t: "Pick the vehicles you work on", d: "So people can find you by their van." },
    !b.videoIds.length && { t: "Link a YouTube build tour", d: "A walkaround video sells a build better than anything." },
  ].filter(Boolean) as { t: string; d: string }[];

  return (
    <div className="space-y-10">
      {(sp.welcome || sp.saved) && (
        <div className="flex items-start gap-3 rounded-2xl bg-forest-50 p-4 ring-1 ring-forest-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest-600" />
          <div className="text-sm">
            <p className="font-bold text-forest-800">{sp.welcome ? "Your workshop is live on Camper India!" : "Profile saved."}</p>
            {sp.welcome && <p className="text-forest-800/80">Share <b>{publicUrl}</b> on Instagram and WhatsApp so people can request quotes.</p>}
          </div>
        </div>
      )}

      <section className="bg-night relative overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-10 sm:py-10">
        <svg viewBox="200 0 400 200" className="absolute right-0 bottom-0 h-full opacity-40" aria-hidden>
          <circle cx="470" cy="120" r="46" fill="#ff8a2b" />
          <path d="M200 200 L300 110 L360 160 L450 80 L540 150 L600 110 V200Z" fill="#3a2a6b" />
        </svg>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-brand-300 uppercase">Builder dashboard</p>
            <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">{b.name}</h1>
            <p className="mt-2 text-white/70">
              {waiting.length ? `${waiting.length} quote request${waiting.length > 1 ? "s" : ""} waiting for your price.` : "No new requests right now."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/builders/${b.slug}`} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-bold ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20">
              <Eye className="h-4 w-4" /> View public page
            </Link>
            <Link href="/workshop/profile" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-bold ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20"><PencilLine className="h-4 w-4" /> Edit profile</Link>
            <Link href="/host/vans/new" className="btn"><Plus className="h-4 w-4" /> Add a van you built</Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={<BellRing className="h-5 w-5" />} tone="bg-amber-100 text-amber-700" label="New requests" value={waiting.length} />
        <Stat icon={<Send className="h-5 w-5" />} tone="bg-sky-100 text-sky-700" label="Quotes awaiting a reply" value={open.length} />
        <Stat icon={<Sparkles className="h-5 w-5" />} tone="bg-forest-100 text-forest-700" label="Quotes accepted" value={won.length} />
        <Stat icon={<Images className="h-5 w-5" />} tone="bg-brand-100 text-brand-700" label="Vans on your page" value={vans.length} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          <h2 className="section-title flex items-center gap-2">
            <Inbox className="h-5 w-5 text-brand-500" /> Quote requests
            {unread > 0 && <span className="rounded-full bg-amber-400 px-2.5 py-0.5 font-sans text-sm font-bold text-amber-950">{unread} new</span>}
          </h2>
          <QuoteList rows={quotes} side="builder" empty={<>No requests yet. Share <b>{publicUrl}</b> to get your first one.</>} />

          <div className="flex flex-wrap items-end justify-between gap-3 pt-6">
            <h2 className="section-title">Your builds</h2>
            <div className="flex gap-2">
              {ownVans.some((v) => v.forRent) && <Link href="/host/bookings" className="btn-outline py-2"><CalendarCheck className="h-4 w-4" /> Rental bookings</Link>}
              <Link href="/host/vans/new" className="btn-outline py-2"><Plus className="h-4 w-4" /> Add a van</Link>
            </div>
          </div>
          {vans.length === 0 ? (
            <p className="card text-center text-sm text-stone-500">Add the vans you&apos;ve built. Each gets its own page with photos, a video tour and specs; mark it for rent or showcase only.</p>
          ) : (
            <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
              {vans.map((v) => (
                <li key={v.id} className="space-y-2">
                  <BuildVanCard van={v} />
                  {v.hostId === user.id && (
                    <div className="flex gap-2">
                      <Link href={`/host/vans/${v.id}/photos`} className="btn-outline flex-1 py-1.5 text-xs"><Images className="h-3.5 w-3.5" /> Photos</Link>
                      {v.forRent && <Link href={`/host/vans/${v.id}/calendar`} className="btn-outline flex-1 py-1.5 text-xs"><CalendarDays className="h-3.5 w-3.5" /> Calendar</Link>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-4">
          <div className="card space-y-3">
            <p className="font-display text-lg font-bold">Your link</p>
            <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-sm font-semibold break-all ring-1 ring-stone-200">{publicUrl}</p>
            <p className="text-xs text-stone-500">Put it in your Instagram bio and WhatsApp business profile. Everyone who taps it can ask you for a quote.</p>
          </div>
          {todo.length > 0 && (
            <div className="card space-y-3">
              <p className="font-display text-lg font-bold">Get more requests</p>
              <ul className="space-y-3">
                {todo.map((t) => (
                  <li key={t.t}>
                    <Link href="/workshop/profile" className="group block">
                      <span className="flex items-center gap-2 text-sm font-bold group-hover:text-brand-600"><MessageSquareQuote className="h-4 w-4 text-brand-500" /> {t.t}</span>
                      <span className="block pl-6 text-xs text-stone-500">{t.d}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function Stat({ icon, tone, label, value }: { icon: React.ReactNode; tone: string; label: string; value: number }) {
  return (
    <div className="card p-5">
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <p className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">{value}</p>
      <p className="mt-0.5 text-sm text-stone-500">{label}</p>
    </div>
  );
}
