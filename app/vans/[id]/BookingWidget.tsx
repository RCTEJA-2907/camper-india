"use client";

import { useActionState, useMemo, useState } from "react";
import { estimateTrip, inr } from "@/lib/pricing";
import { addDays, daysBetween, eachDay, fmtDate, monthStart } from "@/lib/dates";
import type { CalendarRange } from "@/lib/types";
import { requestBooking } from "@/app/actions";
import { Legend, MonthCalendar, MonthNav, rangeOn } from "@/app/components/MonthCalendar";

interface Props {
  vanId: number;
  listedPrice: number;
  agreedPrice: number;
  kmPerDay: number;
  extraKmRate: number;
  deposit: number;
  seats: number;
  minDays: number;
  ranges: CalendarRange[]; // booked + blocked only
  today: string;
  canBook: boolean;
}

export function BookingWidget(p: Props) {
  const [state, action, pending] = useActionState(requestBooking, undefined);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [km, setKm] = useState(900);
  const [month, setMonth] = useState(monthStart(p.today));

  const unavailable = (d: string) => d < p.today || !!rangeOn(p.ranges, d);
  const days = start && end ? daysBetween(start, end) : 0;
  const rates = { pricePerDay: p.agreedPrice, kmPerDay: p.kmPerDay, extraKmRate: p.extraKmRate };
  const est = estimateTrip(rates, Math.max(days, 1), km);
  const negotiated = p.agreedPrice !== p.listedPrice;

  const clash = useMemo(() => (start && end ? eachDay(start, end).some(unavailable) : false), [start, end]); // eslint-disable-line react-hooks/exhaustive-deps
  const tooShort = days > 0 && days < p.minDays;
  const problem = clash ? "Some of those days aren't available." : tooShort ? `Minimum trip is ${p.minDays} days.` : null;

  function pick(d: string) {
    // First click = pick-up, second click = drop-off. The drop-off day may be the first day of someone else's trip.
    if (!start || end || d <= start) {
      if (unavailable(d)) return;
      setStart(d);
      setEnd("");
    } else {
      setEnd(d);
    }
  }

  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="vanId" value={p.vanId} />
      <input type="hidden" name="start_date" value={start} />
      <input type="hidden" name="end_date" value={end} />
      <div>
        <p className="text-2xl font-bold">
          {inr(p.agreedPrice)} <span className="text-sm font-normal text-stone-500">/ day</span>
        </p>
        {negotiated && <p className="text-sm text-forest-700">Your agreed price (listed at <s>{inr(p.listedPrice)}</s>)</p>}
        <p className="text-sm text-stone-500">
          {p.kmPerDay} km/day included · {inr(p.extraKmRate)}/km after that
          {p.minDays > 1 && <> · min {p.minDays} days</>}
        </p>
      </div>

      <div className="space-y-2">
        <MonthNav month={month} setMonth={setMonth} min={monthStart(p.today)} />
        <MonthCalendar
          month={month}
          tone={(d) => (d < p.today ? "past" : rangeOn(p.ranges, d) ? "blocked" : "free")}
          title={(d) => (rangeOn(p.ranges, d) ? "Not available" : undefined)}
          selected={(d) => (d === start ? "start" : d === end ? "end" : start && end && d > start && d < end ? "inside" : null)}
          onDayClick={pick}
        />
        <Legend items={[["free", "Available"], ["blocked", "Not available"], ["selected", "Your trip"]]} />
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg border border-stone-300 px-3 py-2">
          <span className="label">Pick-up</span>{start ? fmtDate(start, { weekday: "short", day: "numeric", month: "short" }) : "Tap a date"}
        </div>
        <div className="rounded-lg border border-stone-300 px-3 py-2">
          <span className="label">Drop-off</span>{end ? fmtDate(end, { weekday: "short", day: "numeric", month: "short" }) : start ? "Tap a date" : "—"}
        </div>
        <label><span className="label">Guests</span>
          <input type="number" name="guests" min={1} max={p.seats} defaultValue={2} className="input" />
        </label>
        <label><span className="label">Est. total km</span>
          <input type="number" name="est_km" min={0} step={50} value={km} onChange={(e) => setKm(Number(e.target.value))} className="input" />
        </label>
      </div>

      {days > 0 && !problem && (
        <dl className="space-y-1 border-t border-stone-100 pt-3 text-sm">
          <Row k={`${inr(p.agreedPrice)} × ${days} day${days > 1 ? "s" : ""}`} v={inr(est.base)} />
          <Row k={`${est.includedKm} km included`} v="₹0" />
          {est.extraKm > 0 && <Row k={`${est.extraKm} extra km × ${inr(p.extraKmRate)}`} v={inr(est.extraKmCost)} />}
          <Row k="Estimated total" v={inr(est.total)} bold />
          <Row k="Refundable deposit" v={inr(p.deposit)} />
        </dl>
      )}
      {(problem || state?.error) && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{problem ?? state?.error}</p>}

      {p.canBook ? (
        <button className="btn w-full" disabled={!start || !end || !!problem || pending}>
          {pending ? "Sending…" : start && end ? "Request to book" : "Pick your dates"}
        </button>
      ) : (
        <a href="/login" className="btn w-full">Log in as a renter to book</a>
      )}
      <p className="text-center text-xs text-stone-400">You won&apos;t be charged yet. The host confirms first.</p>
      {start && !end && <p className="text-center text-xs text-stone-500">Now tap your drop-off day (earliest {fmtDate(addDays(start, p.minDays))}).</p>}
    </form>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "border-t border-stone-100 pt-2 font-bold" : ""}`}>
      <dt className={bold ? "" : "text-stone-600"}>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
