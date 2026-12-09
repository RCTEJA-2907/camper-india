"use client";

import { useActionState, useState } from "react";
import { updateBooking } from "@/app/actions";
import { SubmitButton, useActionToast } from "@/app/components/forms";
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
  const [state, run] = useActionState(updateBooking, undefined);
  useActionToast(state);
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
    <div className="card space-y-4 ring-2 ring-brand-200">
      <h2 className="section-title">{isHost ? "Your move" : "Manage booking"}</h2>
      {state?.error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-forest-50 px-4 py-3 text-sm font-medium text-forest-800 ring-1 ring-forest-100">{state.ok}</p>}

      <div className="flex flex-wrap gap-2">
        {actions.includes("accept") && (
          <form action={run}>{hidden("accept")}<SubmitButton pendingText="Accepting…">Accept booking</SubmitButton></form>
        )}
        {actions.includes("decline") && <button type="button" className="btn-outline" onClick={() => setOpen("decline")}>Decline</button>}
        {actions.includes("complete") && <button type="button" className="btn" onClick={() => setOpen("complete")}>Van is back: close trip</button>}
        {actions.includes("cancel") && <button type="button" className="btn-outline" onClick={() => setOpen("cancel")}>Cancel booking</button>}
      </div>

      {shown === "decline" || shown === "cancel" ? (
        <form action={run} className="space-y-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
          {hidden(shown)}
          <textarea name="note" rows={2} className="input" placeholder={shown === "decline" ? "Optional: tell the renter why" : "Reason for cancelling"} />
          <SubmitButton className="btn-dark" pendingText={shown === "decline" ? "Declining…" : "Cancelling…"}>{shown === "decline" ? "Decline request" : "Yes, cancel it"}</SubmitButton>
        </form>
      ) : null}

      {shown === "complete" && (
        <form action={run} className="space-y-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
          {hidden("complete")}
          <label className="block"><span className="label">Kilometres driven (odometer)</span>
            <input name="actual_km" type="number" min={0} value={km} onChange={(e) => setKm(Number(e.target.value))} className="input w-40" required />
          </label>
          <p className="text-sm">Final bill: <b>{inr(estimateTrip(rates, days, km).total)}</b></p>
          <input name="note" className="input" placeholder="Optional note (fuel level, damage, etc.)" />
          <SubmitButton pendingText="Closing trip…">Close trip</SubmitButton>
        </form>
      )}

      {actions.includes("review") && (
        <form id="review" action={run} className="space-y-3 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
          {hidden("review")}
          <p className="font-display text-lg font-bold">How was your trip?</p>
          <select name="rating" defaultValue="5" className="input w-40">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
          </select>
          <textarea name="note" rows={3} className="input" placeholder="What did you love? Anything the next traveller should know?" />
          <SubmitButton pendingText="Posting…">Post review</SubmitButton>
        </form>
      )}
    </div>
  );
}
