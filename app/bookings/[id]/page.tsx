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
import { ArrowLeft, CalendarArrowDown, CalendarArrowUp, MapPin, MessageCircle, PartyPopper, PenLine, Receipt, Sun, Users } from "lucide-react";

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
      cover: sql<string | null>`(SELECT url FROM van_media m WHERE m.van_id = ${vans.id} AND m.kind = 'image' ORDER BY sort LIMIT 1)`,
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
    <div className="mx-auto max-w-5xl space-y-6">
      {isNew && (
        <p className="flex items-center gap-2 rounded-2xl bg-forest-50 px-5 py-4 text-sm font-semibold text-forest-800 ring-1 ring-forest-100">
          <PartyPopper className="h-4 w-4" /> Request sent to {row.hostName}. You&apos;ll see their answer here.
        </p>
      )}
      <Link href={isHost ? "/host/bookings" : "/trips"} className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> {isHost ? "All bookings" : "My trips"}
      </Link>

      <section className="relative overflow-hidden rounded-3xl bg-ink-900 text-white">
        {row.cover && <img src={row.cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/70 to-ink-900/10" />
        <div className="relative flex min-h-56 flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-white/70">Booking #{b.id}</span>
              <StatusBadge status={b.status} />
            </div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              <Link href={`/vans/${van.id}`} className="hover:underline">{van.title}</Link>
            </h1>
            <p className="flex flex-wrap items-center gap-x-3 text-white/80">
              <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{van.city}</span>
              <span>{isHost ? `Renter: ${row.renterName}` : `Host: ${row.hostName}`}</span>
            </p>
          </div>
          <form action={openBookingChat}>
            <input type="hidden" name="bookingId" value={b.id} />
            <button className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-ink-900 transition hover:bg-white/90">
              <MessageCircle className="h-4 w-4" /> Message {isHost ? row.renterName : row.hostName}
            </button>
          </form>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card grid grid-cols-2 gap-5 sm:grid-cols-4">
            <Info icon={<CalendarArrowUp className="h-4 w-4" />} k="Pick-up" v={fmtDate(b.startDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} />
            <Info icon={<CalendarArrowDown className="h-4 w-4" />} k="Drop-off" v={fmtDate(b.endDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} />
            <Info icon={<Sun className="h-4 w-4" />} k="Days" v={String(days)} />
            <Info icon={<Users className="h-4 w-4" />} k="Guests" v={String(b.guests)} />
          </section>

          <BookingActions bookingId={b.id} actions={actions} isHost={isHost} rates={b} days={days} estKm={b.estKm} />

          {b.status === "completed" && b.renterId === user.id && (
            <Link href={`/stories/new?van=${van.id}`} className="bg-night flex items-center justify-between gap-4 rounded-2xl p-5 text-white transition hover:brightness-110">
              <span>
                <span className="block font-bold">Write about this trip</span>
                <span className="block text-sm text-white/70">Share your route, tips and videos to inspire the next traveller.</span>
              </span>
              <PenLine className="h-6 w-6 shrink-0 text-brand-300" />
            </Link>
          )}

          <section className="card">
            <h2 className="section-title mb-5">Trip timeline</h2>
            <ol className="relative space-y-6 before:absolute before:top-2 before:bottom-2 before:left-[9px] before:w-0.5 before:bg-stone-200">
              {events.map(({ e, actor }, i) => (
                <li key={e.id} className="relative pl-9">
                  <span className={`absolute top-0.5 left-0 grid h-5 w-5 place-items-center rounded-full ring-4 ring-white ${i === events.length - 1 ? "bg-sunset" : "bg-stone-300"}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>
                  <p className="font-bold">{EVENT_TEXT[e.status]}{actor && <span className="font-normal text-stone-500"> by {actor}</span>}</p>
                  {e.note && <p className="mt-1 rounded-xl bg-stone-50 px-3 py-2 text-sm text-stone-700">“{e.note}”</p>}
                  <p className="mt-1 text-xs text-stone-400">
                    {new Date(e.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="card h-fit space-y-2.5 text-sm md:sticky md:top-24">
          <h2 className="section-title mb-2 flex items-center gap-2"><Receipt className="h-5 w-5 text-brand-500" /> {final ? "Final bill" : "Price estimate"}</h2>
          <Row k={`${inr(b.pricePerDay)} × ${days} days`} v={inr(quote.base)} />
          {b.pricePerDay !== van.pricePerDay && <p className="text-xs font-semibold text-forest-700">Agreed price (listed {inr(van.pricePerDay)})</p>}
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
          <div className="!mt-4 rounded-xl bg-stone-50 px-3 py-2.5"><Row k="Refundable deposit" v={inr(van.deposit)} /></div>
        </aside>
      </div>
    </div>
  );
}

function Info({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div>
      <p className="label flex items-center gap-1.5"><span className="text-brand-500">{icon}</span>{k}</p>
      <p className="font-bold">{v}</p>
    </div>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${bold ? "border-t border-stone-200 pt-3 text-base font-extrabold" : ""}`}>
      <span className={bold ? "" : "text-stone-600"}>{k}</span><span>{v}</span>
    </div>
  );
}
