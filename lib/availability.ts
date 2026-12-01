import "server-only";
import { and, eq, gt, inArray, lt, ne } from "drizzle-orm";
import { db, schema, type Tx } from "./db";
import { daysBetween, todayIso } from "./dates";
import type { CalendarRange, Van } from "./types";

const { bookings, vanBlocks, users } = schema;

/** Everything that makes a van unavailable (or pending) between `from` and `to`. */
export async function calendarFor(vanId: number, from: string, to: string, opts: { withNames?: boolean } = {}): Promise<CalendarRange[]> {
  const [bk, bl] = await Promise.all([
    db
      .select({ id: bookings.id, start: bookings.startDate, end: bookings.endDate, status: bookings.status, renter: users.name })
      .from(bookings)
      .innerJoin(users, eq(users.id, bookings.renterId))
      .where(and(
        eq(bookings.vanId, vanId),
        inArray(bookings.status, ["requested", "accepted", "completed"]),
        lt(bookings.startDate, to),
        gt(bookings.endDate, from),
      )),
    db.select().from(vanBlocks).where(and(eq(vanBlocks.vanId, vanId), lt(vanBlocks.startDate, to), gt(vanBlocks.endDate, from))),
  ]);
  return [
    ...bk.map((b): CalendarRange => ({
      start: b.start,
      end: b.end,
      kind: b.status === "requested" ? "requested" : "booked",
      label: opts.withNames ? b.renter : b.status === "requested" ? "Requested" : "Booked",
      bookingId: opts.withNames ? b.id : undefined,
    })),
    ...bl.map((b): CalendarRange => ({ start: b.startDate, end: b.endDate, kind: "blocked", label: b.note || "Blocked", blockId: b.id })),
  ];
}

/** Why these dates can't be booked, or null if they can. Pending requests don't block other requests. */
export async function bookingProblem(
  van: Pick<Van, "id" | "minDays">,
  start: string,
  end: string,
  opts: { tx?: Tx; ignoreBookingId?: number; allowPast?: boolean } = {},
): Promise<string | null> {
  const q = opts.tx ?? db;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return "Pick a pick-up and drop-off date.";
  if (end <= start) return "Drop-off has to be after pick-up.";
  if (!opts.allowPast && start < todayIso()) return "Pick-up can't be in the past.";
  if (daysBetween(start, end) < van.minDays) return `This van needs at least ${van.minDays} days.`;

  const clash = await q
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(
      eq(bookings.vanId, van.id),
      inArray(bookings.status, ["accepted", "completed"]),
      lt(bookings.startDate, end),
      gt(bookings.endDate, start),
      ...(opts.ignoreBookingId ? [ne(bookings.id, opts.ignoreBookingId)] : []),
    ))
    .limit(1);
  if (clash.length) return "Those dates are already booked.";

  const blocked = await q
    .select({ id: vanBlocks.id })
    .from(vanBlocks)
    .where(and(eq(vanBlocks.vanId, van.id), lt(vanBlocks.startDate, end), gt(vanBlocks.endDate, start)))
    .limit(1);
  if (blocked.length) return "The host has blocked some of those dates.";
  return null;
}
