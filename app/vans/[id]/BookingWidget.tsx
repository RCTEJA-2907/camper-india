"use client";

import { useState } from "react";
import { daysBetween, estimateTrip, inr } from "@/lib/pricing";
import { requestBooking } from "@/app/actions";

interface Props {
  vanId: number;
  listedPrice: number;
  agreedPrice: number;
  kmPerDay: number;
  extraKmRate: number;
  deposit: number;
  sleeps: number;
  canBook: boolean;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function BookingWidget(p: Props) {
  const today = new Date();
  const [start, setStart] = useState(iso(new Date(today.getTime() + 7 * 864e5)));
  const [end, setEnd] = useState(iso(new Date(today.getTime() + 10 * 864e5)));
  const [km, setKm] = useState(900);
  const days = daysBetween(start, end);
  const est = estimateTrip({ price_per_day: p.agreedPrice, km_per_day: p.kmPerDay, extra_km_rate: p.extraKmRate }, days, km);
  const negotiated = p.agreedPrice !== p.listedPrice;

  return (
    <form action={requestBooking} className="card space-y-4">
      <input type="hidden" name="vanId" value={p.vanId} />
      <div>
        <p className="text-2xl font-bold">
          {inr(p.agreedPrice)} <span className="text-sm font-normal text-stone-500">/ day</span>
        </p>
        {negotiated && (
          <p className="text-sm text-forest-700">
            Your agreed price (listed at <s>{inr(p.listedPrice)}</s>)
          </p>
        )}
        <p className="text-sm text-stone-500">
          {p.kmPerDay} km/day included · {inr(p.extraKmRate)}/km after that
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label><span className="label">Pick-up</span>
          <input type="date" name="start_date" value={start} min={iso(today)} onChange={(e) => setStart(e.target.value)} className="input" required />
        </label>
        <label><span className="label">Drop-off</span>
          <input type="date" name="end_date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className="input" required />
        </label>
        <label><span className="label">Guests</span>
          <input type="number" name="guests" min={1} max={p.sleeps + 2} defaultValue={2} className="input" />
        </label>
        <label><span className="label">Est. total km</span>
          <input type="number" name="est_km" min={0} step={50} value={km} onChange={(e) => setKm(Number(e.target.value))} className="input" />
        </label>
      </div>
      <dl className="space-y-1 border-t border-stone-100 pt-3 text-sm">
        <Row k={`${inr(p.agreedPrice)} × ${est.days} day${est.days > 1 ? "s" : ""}`} v={inr(est.base)} />
        <Row k={`${est.includedKm} km included`} v="₹0" />
        {est.extraKm > 0 && <Row k={`${est.extraKm} extra km × ${inr(p.extraKmRate)}`} v={inr(est.extraKmCost)} />}
        <Row k="Estimated total" v={inr(est.total)} bold />
        <Row k="Refundable deposit" v={inr(p.deposit)} />
      </dl>
      {p.canBook ? (
        <button className="btn w-full">Request to book</button>
      ) : (
        <a href="/login" className="btn w-full">Log in as a renter to book</a>
      )}
      <p className="text-center text-xs text-stone-400">You won&apos;t be charged yet. The host confirms first.</p>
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
