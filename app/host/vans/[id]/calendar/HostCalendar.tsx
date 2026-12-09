"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { blockDates } from "@/app/actions";
import { SubmitButton, useActionToast } from "@/app/components/forms";
import { addMonths, fmtDate, monthStart } from "@/lib/dates";
import type { CalendarRange } from "@/lib/types";
import { Legend, MonthCalendar, MonthNav, rangeOn } from "@/app/components/MonthCalendar";

export function HostCalendar({ vanId, ranges, today }: { vanId: number; ranges: CalendarRange[]; today: string }) {
  const router = useRouter();
  const [state, action] = useActionState(blockDates, undefined);
  useActionToast(state);
  const [month, setMonth] = useState(monthStart(today));
  const [start, setStart] = useState("");
  const [end, setEnd] = useState(""); // inclusive last day
  // Once the days are blocked, clear the selection so the calendar shows the new block.
  useEffect(() => {
    if (state?.ok) { setStart(""); setEnd(""); }
  }, [state]);

  function click(d: string) {
    const r = rangeOn(ranges, d);
    if (r?.bookingId && !start) return router.push(`/bookings/${r.bookingId}`);
    if (!start || end || d < start) { setStart(d); setEnd(""); }
    else setEnd(d);
  }
  const last = end || start;

  return (
    <div className="space-y-4">
      <MonthNav month={month} setMonth={setMonth} min={monthStart(today)} />
      <div className="grid gap-8 md:grid-cols-2">
        {[month, addMonths(month, 1)].map((m) => (
          <MonthCalendar
            key={m}
            month={m}
            tone={(d) => {
              if (d < today) return "past";
              const r = rangeOn(ranges, d);
              return r ? r.kind : "free";
            }}
            title={(d) => {
              const r = rangeOn(ranges, d);
              return r ? `${r.kind === "blocked" ? "Blocked" : r.kind === "requested" ? "Request" : "Booked"}: ${r.label}` : undefined;
            }}
            selected={(d) => (start && d === start ? "start" : end && d === end ? "end" : start && end && d > start && d < end ? "inside" : null)}
            onDayClick={click}
          />
        ))}
      </div>
      <Legend items={[["free", "Free"], ["booked", "Confirmed booking"], ["requested", "Pending request"], ["blocked", "Blocked by you"]]} />

      <form action={action} className="flex flex-wrap items-center gap-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
        <input type="hidden" name="vanId" value={vanId} />
        <input type="hidden" name="start" value={start} />
        <input type="hidden" name="end" value={last} />
        <p className="min-w-48 flex-1 text-sm">
          {start ? (
            <>Block <b>{fmtDate(start)}</b>{last !== start && <> to <b>{fmtDate(last)}</b></>}</>
          ) : (
            "Tap a day (or a first and last day) to block it. Tap a booking to open it."
          )}
        </p>
        <input name="note" placeholder="Note, e.g. servicing" className="input w-52" />
        <SubmitButton disabled={!start} pendingText="Blocking…">Block dates</SubmitButton>
        {start && <button type="button" className="btn-outline" onClick={() => { setStart(""); setEnd(""); }}>Clear</button>}
        {state?.error && <p className="w-full text-sm font-medium text-rose-600">{state.error}</p>}
      </form>
    </div>
  );
}
