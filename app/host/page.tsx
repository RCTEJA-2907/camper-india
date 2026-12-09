import Link from "next/link";
import { requireHost } from "@/lib/auth";
import { listBookings, listVans } from "@/lib/queries";
import { bookingTab } from "@/lib/bookings";
import { todayIso } from "@/lib/dates";
import { inr } from "@/lib/pricing";
import { BookingList, EmptyState } from "../components/BookingList";
import { BellRing, CalendarCheck, CalendarDays, Images, Plus, Route, TrendingUp, Wallet } from "lucide-react";
import { Stars } from "../components/Stars";

export const dynamic = "force-dynamic";

export default async function HostDashboard() {
  const host = await requireHost();
  const today = todayIso();
  const [vans, rows] = await Promise.all([listVans({ hostId: host.id, includeHidden: true }), listBookings({ hostId: host.id })]);
  const requests = rows.filter((r) => bookingTab(r.booking, today) === "requests");
  const coming = rows.filter((r) => ["upcoming", "ongoing"].includes(bookingTab(r.booking, today)));
  const earned = rows.filter((r) => r.booking.status === "completed").reduce((s, r) => s + (r.booking.finalTotal ?? 0), 0);
  const confirmed = coming.reduce((s, r) => s + r.booking.quotedTotal, 0);

  return (
    <div className="space-y-12">
      <section className="bg-night relative overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-10 sm:py-10">
        <svg viewBox="200 0 400 200" className="absolute right-0 bottom-0 h-full opacity-40" aria-hidden>
          <circle cx="470" cy="120" r="46" fill="#ff8a2b" />
          <path d="M200 200 L300 110 L360 160 L450 80 L540 150 L600 110 V200Z" fill="#3a2a6b" />
        </svg>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-brand-300 uppercase">Host dashboard</p>
            <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">Namaste, {host.name.split(" ")[0]} 👋</h1>
            <p className="mt-2 text-white/70">
              {requests.length ? `${requests.length} request${requests.length > 1 ? "s" : ""} waiting for your reply.` : "You're all caught up."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/host/bookings" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-bold ring-1 ring-white/20 backdrop-blur transition hover:bg-white/20">
              <CalendarCheck className="h-4 w-4" /> All bookings
            </Link>
            <Link href="/host/vans/new" className="btn"><Plus className="h-4 w-4" /> List a van</Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={<BellRing className="h-5 w-5" />} tone="bg-amber-100 text-amber-700" label="Requests waiting" value={String(requests.length)} />
        <Stat icon={<Route className="h-5 w-5" />} tone="bg-sky-100 text-sky-700" label="Upcoming & on the road" value={String(coming.length)} />
        <Stat icon={<Wallet className="h-5 w-5" />} tone="bg-forest-100 text-forest-700" label="Confirmed, not yet paid out" value={inr(confirmed)} />
        <Stat icon={<TrendingUp className="h-5 w-5" />} tone="bg-brand-100 text-brand-700" label="Earned from completed trips" value={inr(earned)} />
      </div>

      <section className="space-y-4">
        <h2 className="section-title flex items-center gap-2">
          Needs your reply {requests.length > 0 && <span className="rounded-full bg-amber-400 px-2.5 py-0.5 font-sans text-sm font-bold text-amber-950">{requests.length}</span>}
        </h2>
        <BookingList rows={requests} viewer="host" empty="No requests waiting." />
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="section-title">Coming up</h2>
          <Link href="/host/bookings?tab=upcoming" className="text-sm font-bold text-brand-600 hover:underline">See all →</Link>
        </div>
        <BookingList rows={coming.slice(0, 5)} viewer="host" empty="No confirmed trips coming up." />
      </section>

      <section className="space-y-4">
        <h2 className="section-title">Your vans</h2>
        {vans.length === 0 ? (
          <EmptyState>You haven&apos;t listed a van yet.</EmptyState>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {vans.map((v) => (
              <li key={v.id} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-stone-900/[0.06]">
                <Link href={`/vans/${v.id}`} className="relative block aspect-[16/9] overflow-hidden bg-stone-200">
                  {v.cover && <img src={v.cover} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold shadow-sm">{inr(v.pricePerDay)}/day</span>
                  {v.hiddenAt && <span title={v.hiddenReason ?? undefined} className="absolute top-3 right-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">Hidden by Camper India</span>}
                </Link>
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/vans/${v.id}`} className="font-bold leading-snug hover:text-brand-600">{v.title}</Link>
                    <span className="shrink-0"><Stars rating={v.rating} count={v.reviewCount} /></span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href={`/host/vans/${v.id}/calendar`} className="btn-outline py-2"><CalendarDays className="h-4 w-4" /> Calendar</Link>
                    <Link href={`/host/vans/${v.id}/photos`} className="btn-outline py-2"><Images className="h-4 w-4" /> Photos</Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, tone, label, value }: { icon: React.ReactNode; tone: string; label: string; value: string }) {
  return (
    <div className="card p-5">
      <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <p className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">{value}</p>
      <p className="mt-0.5 text-sm text-stone-500">{label}</p>
    </div>
  );
}
