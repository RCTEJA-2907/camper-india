import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listBookings, listVans } from "@/lib/queries";
import { bookingTab } from "@/lib/bookings";
import { todayIso } from "@/lib/dates";
import { inr } from "@/lib/pricing";
import { BookingList } from "../components/BookingList";
import { Stars } from "../components/Stars";

export const dynamic = "force-dynamic";

export default async function HostDashboard() {
  const host = await requireUser("host");
  const today = todayIso();
  const [vans, rows] = await Promise.all([listVans({ hostId: host.id }), listBookings({ hostId: host.id })]);
  const requests = rows.filter((r) => bookingTab(r.booking, today) === "requests");
  const coming = rows.filter((r) => ["upcoming", "ongoing"].includes(bookingTab(r.booking, today)));
  const earned = rows.filter((r) => r.booking.status === "completed").reduce((s, r) => s + (r.booking.finalTotal ?? 0), 0);
  const confirmed = coming.reduce((s, r) => s + r.booking.quotedTotal, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Namaste, {host.name.split(" ")[0]}</h1>
        <div className="flex gap-2">
          <Link href="/host/bookings" className="btn-outline">All bookings</Link>
          <Link href="/host/vans/new" className="btn">+ List a van</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Requests waiting" value={String(requests.length)} />
        <Stat label="Upcoming & on the road" value={String(coming.length)} />
        <Stat label="Confirmed, not yet paid out" value={inr(confirmed)} />
        <Stat label="Earned from completed trips" value={inr(earned)} />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">Needs your reply</h2>
        <BookingList rows={requests} viewer="host" empty="No requests waiting." />
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-bold">Coming up</h2>
          <Link href="/host/bookings?tab=upcoming" className="text-sm text-brand-600">See all</Link>
        </div>
        <BookingList rows={coming.slice(0, 5)} viewer="host" empty="No confirmed trips coming up." />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Your vans</h2>
        {vans.length === 0 ? (
          <p className="card text-stone-500">You haven&apos;t listed a van yet.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {vans.map((v) => (
              <li key={v.id} className="card flex gap-4 p-3">
                <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-stone-200">
                  {v.cover && <img src={v.cover} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <Link href={`/vans/${v.id}`} className="block truncate font-semibold hover:text-brand-600">{v.title}</Link>
                  <p className="text-sm text-stone-500">{inr(v.pricePerDay)}/day · <Stars rating={v.rating} count={v.reviewCount} /></p>
                  <Link href={`/host/vans/${v.id}/calendar`} className="inline-block text-sm font-semibold text-brand-600">📅 Calendar & availability</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <p className="text-xs uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
