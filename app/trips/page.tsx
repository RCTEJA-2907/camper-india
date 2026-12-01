import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { inr } from "@/lib/pricing";
import type { Booking } from "@/lib/types";
import { StatusBadge } from "../components/StatusBadge";
import { setBookingStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function Trips({ searchParams }: { searchParams: Promise<{ requested?: string }> }) {
  const user = await requireUser("renter");
  const { requested } = await searchParams;
  const trips = all<Booking & { title: string; city: string; host_name: string; reviewed: number }>(
    `SELECT b.*, v.title, v.city, u.name AS host_name,
       EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = b.id) AS reviewed
     FROM bookings b JOIN vans v ON v.id = b.van_id JOIN users u ON u.id = v.host_id
     WHERE b.renter_id = ? ORDER BY b.start_date DESC`,
    user.id,
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My trips</h1>
      {requested && <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">Request sent. The host will confirm soon.</p>}
      {trips.length === 0 && <p className="card text-stone-500">No trips yet. <Link href="/" className="text-brand-600">Find a van</Link></p>}
      <ul className="space-y-3">
        {trips.map((t) => (
          <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href={`/vans/${t.van_id}`} className="font-semibold hover:text-brand-600">{t.title}</Link>
              <p className="text-sm text-stone-500">
                {t.city} · {t.start_date} → {t.end_date} · {t.guests} guests · ~{t.est_km} km · host {t.host_name}
              </p>
              <p className="text-sm">{inr(t.price_per_day)}/day · est. total <b>{inr(t.quoted_total)}</b></p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={t.status} />
              {t.status === "accepted" && !t.reviewed && (
                <Link href={`/vans/${t.van_id}#reviews`} className="text-sm text-brand-600">Leave a review</Link>
              )}
              {t.status === "requested" && (
                <form action={setBookingStatus}>
                  <input type="hidden" name="bookingId" value={t.id} />
                  <input type="hidden" name="status" value="cancelled" />
                  <button className="text-sm text-stone-500 hover:text-red-600">Cancel</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
