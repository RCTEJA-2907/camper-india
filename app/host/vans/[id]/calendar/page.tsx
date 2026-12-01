import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, gt } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { calendarFor } from "@/lib/availability";
import { addDays, addMonths, fmtDate, todayIso } from "@/lib/dates";
import { unblockDates, updateBookingRules } from "@/app/actions";
import { HostCalendar } from "./HostCalendar";

export const dynamic = "force-dynamic";

export default async function VanCalendar({ params }: { params: Promise<{ id: string }> }) {
  const host = await requireUser("host");
  const van = await db.query.vans.findFirst({ where: and(eq(schema.vans.id, Number((await params).id)), eq(schema.vans.hostId, host.id)) });
  if (!van) notFound();
  const today = todayIso();
  const ranges = await calendarFor(van.id, addMonths(today, -1), addMonths(today, 13), { withNames: true });
  const blocks = await db.select().from(schema.vanBlocks)
    .where(and(eq(schema.vanBlocks.vanId, van.id), gt(schema.vanBlocks.endDate, today)))
    .orderBy(asc(schema.vanBlocks.startDate));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/host" className="text-sm text-stone-500">← Dashboard</Link>
        <h1 className="text-2xl font-bold">Availability · {van.title}</h1>
        <p className="text-stone-500">Renters can only request free days. Confirmed bookings can&apos;t overlap.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <section className="card"><HostCalendar vanId={van.id} ranges={ranges} today={today} /></section>

        <aside className="space-y-6">
          <form action={updateBookingRules} className="card space-y-2">
            <h2 className="font-bold">Booking rules</h2>
            <input type="hidden" name="vanId" value={van.id} />
            <label className="block"><span className="label">Minimum trip (days)</span>
              <input name="min_days" type="number" min={1} max={60} defaultValue={van.minDays} className="input w-28" />
            </label>
            <button className="btn-outline">Save</button>
          </form>

          <section className="card space-y-2">
            <h2 className="font-bold">Blocked dates</h2>
            {blocks.length === 0 && <p className="text-sm text-stone-500">None.</p>}
            <ul className="space-y-2">
              {blocks.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 text-sm">
                  <span>
                    {fmtDate(b.startDate)}{addDays(b.startDate, 1) !== b.endDate && <> – {fmtDate(addDays(b.endDate, -1))}</>}
                    {b.note && <span className="text-stone-500"> · {b.note}</span>}
                  </span>
                  <form action={unblockDates}>
                    <input type="hidden" name="vanId" value={van.id} />
                    <input type="hidden" name="blockId" value={b.id} />
                    <button className="text-stone-500 hover:text-red-600">Remove</button>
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
