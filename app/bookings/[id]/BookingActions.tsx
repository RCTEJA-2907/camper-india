"use client";

import { useActionState, useState } from "react";
import { updateBooking } from "@/app/actions";
import type { BookingAction } from "@/lib/bookings";
import { estimateTrip, inr, type Rates } from "@/lib/pricing";

interface Props {
  bookingId: number;
  actions: BookingAction[];
  isHost: boolean;
  rates: Rates;
  days: number;
  estKm: number;
}

export function BookingActions({ bookingId, actions, isHost, rates, days, estKm }: Props) {
  const [state, run, pending] = useActionState(updateBooking, undefined);
  const [open, setOpen] = useState<BookingAction | null>(null);
  const [km, setKm] = useState(estKm);
  // Hide a form once its action no longer applies (e.g. right after it succeeded).
  const shown = open && actions.includes(open) ? open : null;
  if (!actions.length && !state) return null;

  const hidden = (a: BookingAction) => (
    <>
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="action" value={a} />
    </>
  );

  return (
    <div className="card space-y-3">
      <h2 className="font-bold">{isHost ? "Your move" : "Manage booking"}</h2>
      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{state.ok}</p>}

      <div className="flex flex-wrap gap-2">
        {actions.includes("accept") && (
          <form action={run}>{hidden("accept")}<button className="btn" disabled={pending}>Accept booking</button></form>
        )}
        {actions.includes("decline") && <button type="button" className="btn-outline" onClick={() => setOpen("decline")}>Decline</button>}
        {actions.includes("complete") && <button type="button" className="btn" onClick={() => setOpen("complete")}>Van is back: close trip</button>}
        {actions.includes("cancel") && <button type="button" className="btn-outline" onClick={() => setOpen("cancel")}>Cancel booking</button>}
      </div>

      {shown === "decline" || shown === "cancel" ? (
        <form action={run} className="space-y-2 rounded-lg bg-stone-50 p-3">
          {hidden(shown)}
          <textarea name="note" rows={2} className="input" placeholder={shown === "decline" ? "Optional: tell the renter why" : "Reason for cancelling"} />
          <button className="btn" disabled={pending}>{shown === "decline" ? "Decline request" : "Yes, cancel it"}</button>
        </form>
      ) : null}

      {shown === "complete" && (
        <form action={run} className="space-y-2 rounded-lg bg-stone-50 p-3">
          {hidden("complete")}
          <label className="block"><span className="label">Kilometres driven (odometer)</span>
            <input name="actual_km" type="number" min={0} value={km} onChange={(e) => setKm(Number(e.target.value))} className="input w-40" required />
          </label>
          <p className="text-sm">Final bill: <b>{inr(estimateTrip(rates, days, km).total)}</b></p>
          <input name="note" className="input" placeholder="Optional note (fuel level, damage, etc.)" />
          <button className="btn" disabled={pending}>Close trip</button>
        </form>
      )}

      {actions.includes("review") && (
        <form id="review" action={run} className="space-y-2">
          {hidden("review")}
          <p className="font-semibold">How was your trip?</p>
          <select name="rating" defaultValue="5" className="input w-40">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
          </select>
          <textarea name="note" rows={3} className="input" placeholder="What did you love? Anything the next traveller should know?" />
          <button className="btn" disabled={pending}>Post review</button>
        </form>
      )}
    </div>
  );
}
