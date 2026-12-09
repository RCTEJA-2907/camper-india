"use client";

import { useActionState, useMemo, useState } from "react";
import { estimateTrip, inr } from "@/lib/pricing";
import { addDays, daysBetween, eachDay, fmtDate, monthStart } from "@/lib/dates";
import type { CalendarRange } from "@/lib/types";
import { useActionToast } from "@/app/components/forms";
import { requestBooking } from "@/app/actions";
import { Legend, MonthCalendar, MonthNav, MonthTitle, rangeOn } from "@/app/components/MonthCalendar";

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
  useActionToast(state);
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
    <form action={action} className="card space-y-5 p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_24px_48px_-20px_rgba(28,25,23,0.3)]">
      <input type="hidden" name="vanId" value={p.vanId} />
      <input type="hidden" name="start_date" value={start} />
      <input type="hidden" name="end_date" value={end} />
      <div>
        <p className="font-display text-3xl font-extrabold">
          {inr(p.agreedPrice)} <span className="font-sans text-base font-medium text-stone-500">/ day</span>
        </p>
        {negotiated && (
          <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-forest-50 px-2.5 py-1 text-xs font-bold text-forest-700 ring-1 ring-forest-100">
            Your agreed price · listed at <s className="font-medium">{inr(p.listedPrice)}</s>
          </p>
        )}
        <p className="mt-1 text-sm text-stone-500">
          {p.kmPerDay} km/day included · {inr(p.extraKmRate)}/km after that
          {p.minDays > 1 && <> · min {p.minDays} days</>}
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl ring-1 ring-stone-300">
        <div className="grid grid-cols-2 divide-x divide-stone-300 border-b border-stone-300">
          <div className={`px-4 py-2.5 ${!start ? "bg-brand-50/60" : ""}`}>
            <span className="block text-[11px] font-extrabold tracking-wide uppercase">Pick-up</span>
            <span className={`text-sm ${start ? "font-semibold" : "text-stone-400"}`}>{start ? fmtDate(start, { weekday: "short", day: "numeric", month: "short" }) : "Tap a date"}</span>
          </div>
          <div className={`px-4 py-2.5 ${start && !end ? "bg-brand-50/60" : ""}`}>
            <span className="block text-[11px] font-extrabold tracking-wide uppercase">Drop-off</span>
            <span className={`text-sm ${end ? "font-semibold" : "text-stone-400"}`}>{end ? fmtDate(end, { weekday: "short", day: "numeric", month: "short" }) : start ? "Tap a date" : "—"}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-stone-300">
          <label className="block px-4 py-2.5"><span className="block text-[11px] font-extrabold tracking-wide uppercase">Guests</span>
            <input type="number" name="guests" min={1} max={p.seats} defaultValue={2} className="w-full bg-transparent text-sm font-semibold outline-none" />
          </label>
          <label className="block px-4 py-2.5"><span className="block text-[11px] font-extrabold tracking-wide uppercase">Est. total km</span>
            <input type="number" name="est_km" min={0} step={50} value={km} onChange={(e) => setKm(Number(e.target.value))} className="w-full bg-transparent text-sm font-semibold outline-none" />
          </label>
        </div>
      </div>

      <div className="space-y-3">
        <MonthNav month={month} setMonth={setMonth} min={monthStart(p.today)}>
          <MonthTitle month={month} />
        </MonthNav>
        <MonthCalendar
          month={month}
          hideTitle
          tone={(d) => (d < p.today ? "past" : rangeOn(p.ranges, d) ? "blocked" : "free")}
          title={(d) => (rangeOn(p.ranges, d) ? "Not available" : undefined)}
          selected={(d) => (d === start ? "start" : d === end ? "end" : start && end && d > start && d < end ? "inside" : null)}
          onDayClick={pick}
        />
        <Legend items={[["free", "Available"], ["blocked", "Not available"], ["selected", "Your trip"]]} />
      </div>

      {days > 0 && !problem && (
        <dl className="space-y-2 border-t border-stone-200 pt-4 text-sm">
          <Row k={`${inr(p.agreedPrice)} × ${days} day${days > 1 ? "s" : ""}`} v={inr(est.base)} />
          <Row k={`${est.includedKm} km included`} v="₹0" />
          {est.extraKm > 0 && <Row k={`${est.extraKm} extra km × ${inr(p.extraKmRate)}`} v={inr(est.extraKmCost)} />}
          <Row k="Estimated total" v={inr(est.total)} bold />
          <Row k="Refundable deposit" v={inr(p.deposit)} />
        </dl>
      )}
      {(problem || state?.error) && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100">{problem ?? state?.error}</p>}

      {p.canBook ? (
        <button className="btn w-full py-3.5 text-base" disabled={!start || !end || !!problem || pending}>
          {pending ? "Sending…" : start && end ? "Request to book" : "Pick your dates"}
        </button>
      ) : (
        <a href="/login" className="btn w-full py-3.5 text-base">Log in as a renter to book</a>
      )}
      <p className="text-center text-xs text-stone-500">You won&apos;t be charged yet. The host confirms first.</p>
      {start && !end && <p className="text-center text-xs font-semibold text-brand-700">Now tap your drop-off day (earliest {fmtDate(addDays(start, p.minDays))}).</p>}
    </form>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "border-t border-stone-200 pt-3 text-base font-extrabold" : ""}`}>
      <dt className={bold ? "" : "text-stone-600"}>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
