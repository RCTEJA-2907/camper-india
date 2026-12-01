import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, or, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { allowedActions } from "@/lib/bookings";
import { daysBetween, fmtDate } from "@/lib/dates";
import { estimateTrip, inr } from "@/lib/pricing";
import { StatusBadge } from "@/app/components/StatusBadge";
import { openBookingChat } from "@/app/actions";
import { BookingActions } from "./BookingActions";

export const dynamic = "force-dynamic";

const { bookings, vans, users, bookingEvents } = schema;

const EVENT_TEXT: Record<string, string> = {
  requested: "Booking requested",
  accepted: "Booking confirmed",
  declined: "Request declined",
  cancelled: "Booking cancelled",
  completed: "Trip completed",
};

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const user = await requireUser();
  const [row] = await db
    .select({
      b: bookings,
      van: vans,
      hostName: users.name,
      renterName: sql<string>`(SELECT name FROM users u WHERE u.id = ${bookings.renterId})`,
      reviewed: sql<boolean>`EXISTS (SELECT 1 FROM reviews r WHERE r.booking_id = ${bookings.id})`,
    })
    .from(bookings)
    .innerJoin(vans, eq(vans.id, bookings.vanId))
    .innerJoin(users, eq(users.id, vans.hostId))
    .where(and(eq(bookings.id, Number((await params).id)), or(eq(bookings.renterId, user.id), eq(vans.hostId, user.id))));
  if (!row) notFound();
  const { b, van } = row;
  const isHost = user.id === van.hostId;
  const events = await db
    .select({ e: bookingEvents, actor: users.name })
    .from(bookingEvents)
    .leftJoin(users, eq(users.id, bookingEvents.actorId))
    .where(eq(bookingEvents.bookingId, b.id))
    .orderBy(asc(bookingEvents.id));

  const days = daysBetween(b.startDate, b.endDate);
  const quote = estimateTrip(b, days, b.estKm);
  const final = b.actualKm !== null ? estimateTrip(b, days, b.actualKm) : null;
  const actions = allowedActions(b, { userId: user.id, hostId: van.hostId, reviewed: row.reviewed });
  const { new: isNew } = await searchParams;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {isNew && <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">Request sent to {row.hostName}. You&apos;ll see their answer here.</p>}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={isHost ? "/host/bookings" : "/trips"} className="text-sm text-stone-500">← {isHost ? "All bookings" : "My trips"}</Link>
          <h1 className="text-2xl font-bold">Booking #{b.id} <StatusBadge status={b.status} /></h1>
          <p className="text-stone-500">
            <Link href={`/vans/${van.id}`} className="text-brand-600">{van.title}</Link> · {van.city} ·{" "}
            {isHost ? `Renter: ${row.renterName}` : `Host: ${row.hostName}`}
          </p>
        </div>
        <form action={openBookingChat}>
          <input type="hidden" name="bookingId" value={b.id} />
          <button className="btn-outline">💬 Message {isHost ? row.renterName : row.hostName}</button>
        </form>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="card grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Info k="Pick-up" v={fmtDate(b.startDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} />
            <Info k="Drop-off" v={fmtDate(b.endDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} />
            <Info k="Days" v={String(days)} />
            <Info k="Guests" v={String(b.guests)} />
          </section>

          <BookingActions bookingId={b.id} actions={actions} isHost={isHost} rates={b} days={days} estKm={b.estKm} />

          <section className="card">
            <h2 className="mb-3 font-bold">History</h2>
            <ol className="space-y-3 border-l-2 border-stone-200 pl-4">
              {events.map(({ e, actor }) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white" />
                  <p className="font-semibold">{EVENT_TEXT[e.status]}{actor && <span className="font-normal text-stone-500"> by {actor}</span>}</p>
                  {e.note && <p className="text-sm text-stone-600">“{e.note}”</p>}
                  <p className="text-xs text-stone-400">
                    {new Date(e.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="card h-fit space-y-2 text-sm">
          <h2 className="font-bold">{final ? "Final bill" : "Price estimate"}</h2>
          <Row k={`${inr(b.pricePerDay)} × ${days} days`} v={inr(quote.base)} />
          {b.pricePerDay !== van.pricePerDay && <p className="text-xs text-forest-700">Agreed price (listed {inr(van.pricePerDay)})</p>}
          <Row k={`${quote.includedKm} km included`} v="₹0" />
          {final ? (
            <>
              <Row k={`Driven: ${b.actualKm} km`} v="" />
              {final.extraKm > 0 && <Row k={`${final.extraKm} extra km × ${inr(b.extraKmRate)}`} v={inr(final.extraKmCost)} />}
              <Row k="Total" v={inr(final.total)} bold />
              {final.total !== b.quotedTotal && <p className="text-xs text-stone-500">Estimated at booking: {inr(b.quotedTotal)}</p>}
            </>
          ) : (
            <>
              <Row k={`Planned: ${b.estKm} km`} v="" />
              {quote.extraKm > 0 && <Row k={`${quote.extraKm} extra km × ${inr(b.extraKmRate)}`} v={inr(quote.extraKmCost)} />}
              <Row k="Estimated total" v={inr(b.quotedTotal)} bold />
              <p className="text-xs text-stone-500">Final bill uses the actual km driven.</p>
            </>
          )}
          <Row k="Refundable deposit" v={inr(van.deposit)} />
        </aside>
      </div>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return <div><p className="label">{k}</p><p className="font-semibold">{v}</p></div>;
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "border-t border-stone-100 pt-2 font-bold" : ""}`}>
      <span className={bold ? "" : "text-stone-600"}>{k}</span><span>{v}</span>
    </div>
  );
}
