import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, gt } from "drizzle-orm";
import { requireHost } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { calendarFor } from "@/lib/availability";
import { addDays, addMonths, fmtDate, todayIso } from "@/lib/dates";
import { unblockDates, updateBookingRules } from "@/app/actions";
import { HostCalendar } from "./HostCalendar";
import { ArrowLeft, Ban, SlidersHorizontal } from "lucide-react";
import { SubmitButton } from "@/app/components/forms";

export const dynamic = "force-dynamic";

export default async function VanCalendar({ params }: { params: Promise<{ id: string }> }) {
  const host = await requireHost();
  const van = await db.query.vans.findFirst({ where: and(eq(schema.vans.id, Number((await params).id)), eq(schema.vans.hostId, host.id)) });
  if (!van) notFound();
  const today = todayIso();
  const ranges = await calendarFor(van.id, addMonths(today, -1), addMonths(today, 13), { withNames: true });
  const blocks = await db.select().from(schema.vanBlocks)
    .where(and(eq(schema.vanBlocks.vanId, van.id), gt(schema.vanBlocks.endDate, today)))
    .orderBy(asc(schema.vanBlocks.startDate));

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link href="/host" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
        <p className="eyebrow">Availability</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{van.title}</h1>
        <p className="text-stone-500">Renters can only request free days. Confirmed bookings can&apos;t overlap.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="card"><HostCalendar vanId={van.id} ranges={ranges} today={today} /></section>

        <aside className="space-y-6">
          <form action={updateBookingRules} className="card space-y-3">
            <h2 className="section-title flex items-center gap-2"><SlidersHorizontal className="h-5 w-5 text-brand-500" /> Booking rules</h2>
            <input type="hidden" name="vanId" value={van.id} />
            <label className="block"><span className="label">Minimum trip (days)</span>
              <span className="flex gap-2">
                <input name="min_days" type="number" min={1} max={60} defaultValue={van.minDays} className="input w-28" />
                <SubmitButton className="btn-outline" pendingText="">Save</SubmitButton>
              </span>
            </label>
          </form>

          <section className="card space-y-3">
            <h2 className="section-title flex items-center gap-2"><Ban className="h-5 w-5 text-brand-500" /> Blocked dates</h2>
            {blocks.length === 0 && <p className="text-sm text-stone-500">None.</p>}
            <ul className="space-y-2">
              {blocks.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2.5 text-sm ring-1 ring-stone-200">
                  <span className="font-semibold">
                    {fmtDate(b.startDate)}{addDays(b.startDate, 1) !== b.endDate && <> – {fmtDate(addDays(b.endDate, -1))}</>}
                    {b.note && <span className="font-normal text-stone-500"> · {b.note}</span>}
                  </span>
                  <form action={unblockDates}>
                    <input type="hidden" name="vanId" value={van.id} />
                    <input type="hidden" name="blockId" value={b.id} />
                    <SubmitButton className="cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-stone-500 hover:bg-rose-50 hover:text-rose-600" pendingText="Removing…">Remove</SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
