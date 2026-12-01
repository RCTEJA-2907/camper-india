import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { listVans } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import type { Booking } from "@/lib/types";
import { StatusBadge } from "../components/StatusBadge";
import { VanCard } from "../components/VanCard";
import { setBookingStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function HostDashboard() {
  const host = await requireUser("host");
  const vans = listVans({ hostId: host.id });
  const bookings = all<Booking & { title: string; renter_name: string }>(
    `SELECT b.*, v.title, u.name AS renter_name FROM bookings b
     JOIN vans v ON v.id = b.van_id JOIN users u ON u.id = b.renter_id
     WHERE v.host_id = ? ORDER BY (b.status = 'requested') DESC, b.start_date`,
    host.id,
  );
  const earnings = bookings.filter((b) => b.status === "accepted").reduce((s, b) => s + b.quoted_total, 0);
  const pending = bookings.filter((b) => b.status === "requested").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Namaste, {host.name.split(" ")[0]}</h1>
        <Link href="/host/vans/new" className="btn">+ List a van</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Vans listed" value={String(vans.length)} />
        <Stat label="Requests waiting" value={String(pending)} />
        <Stat label="Confirmed bookings value" value={inr(earnings)} />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">Booking requests</h2>
        {bookings.length === 0 ? (
          <p className="card text-stone-500">No requests yet.</p>
        ) : (
          <ul className="space-y-3">
            {bookings.map((b) => (
              <li key={b.id} className="card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{b.renter_name} · {b.title}</p>
                  <p className="text-sm text-stone-500">
                    {b.start_date} → {b.end_date} · {b.guests} guests · ~{b.est_km} km · {inr(b.price_per_day)}/day ·
                    est. <b>{inr(b.quoted_total)}</b>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={b.status} />
                  {b.status === "requested" &&
                    (["accepted", "declined"] as const).map((s) => (
                      <form key={s} action={setBookingStatus}>
                        <input type="hidden" name="bookingId" value={b.id} />
                        <input type="hidden" name="status" value={s} />
                        <button className={s === "accepted" ? "btn" : "btn-outline"}>{s === "accepted" ? "Accept" : "Decline"}</button>
                      </form>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">Your vans</h2>
        {vans.length === 0 ? (
          <p className="card text-stone-500">You haven&apos;t listed a van yet.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{vans.map((v) => <VanCard key={v.id} van={v} />)}</div>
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
