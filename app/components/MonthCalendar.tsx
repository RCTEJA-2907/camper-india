"use client";

import { addDays, addMonths, fmtDate } from "@/lib/dates";
import type { CalendarRange } from "@/lib/types";

export type DayTone = "booked" | "requested" | "blocked" | "past" | "free";

export const TONE_STYLE: Record<DayTone, string> = {
  booked: "bg-forest-700 text-white",
  requested: "bg-amber-200 text-amber-900",
  blocked: "bg-stone-300 text-stone-600 line-through",
  past: "text-stone-300",
  free: "bg-white text-stone-800 hover:bg-brand-50",
};

/** Which range (if any) covers day d. Confirmed bookings and blocks beat pending requests. */
export function rangeOn(ranges: CalendarRange[], d: string): CalendarRange | undefined {
  const hits = ranges.filter((r) => r.start <= d && d < r.end);
  return hits.find((r) => r.kind !== "requested") ?? hits[0];
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

interface Props {
  month: string; // YYYY-MM-01
  tone: (d: string) => DayTone;
  title?: (d: string) => string | undefined;
  selected?: (d: string) => "start" | "end" | "inside" | null;
  onDayClick?: (d: string) => void;
}

export function MonthCalendar({ month, tone, title, selected, onDayClick }: Props) {
  const first = month;
  const next = addMonths(month, 1);
  const lead = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7; // Monday-first
  const days: string[] = [];
  for (let d = first; d < next; d = addDays(d, 1)) days.push(d);

  return (
    <div>
      <p className="mb-2 text-center text-sm font-semibold">{fmtDate(month, { month: "long", year: "numeric" })}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {WEEKDAYS.map((w) => <div key={w} className="py-1 text-stone-400">{w}</div>)}
        {Array.from({ length: lead }).map((_, i) => <div key={"x" + i} />)}
        {days.map((d) => {
          const t = tone(d);
          const sel = selected?.(d);
          const clickable = onDayClick && t !== "past";
          return (
            <button
              type="button"
              key={d}
              data-date={d}
              title={title?.(d)}
              disabled={!clickable}
              onClick={() => onDayClick?.(d)}
              className={`aspect-square rounded-md text-sm transition ${TONE_STYLE[t]} ${
                sel === "start" || sel === "end" ? "!bg-brand-600 !text-white ring-2 ring-brand-600" : sel === "inside" ? "!bg-brand-100 !text-brand-700" : ""
              } ${clickable ? "cursor-pointer" : "cursor-default"}`}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Legend({ items }: { items: [DayTone | "selected", string][] }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-stone-600">
      {items.map(([t, label]) => (
        <span key={label} className="flex items-center gap-1">
          <span className={`inline-block h-3 w-3 rounded-sm ring-1 ring-stone-200 ${t === "selected" ? "bg-brand-600" : TONE_STYLE[t].split(" ")[0]}`} />
          {label}
        </span>
      ))}
    </div>
  );
}

export function MonthNav({ month, setMonth, min }: { month: string; setMonth: (m: string) => void; min: string }) {
  return (
    <div className="flex justify-between">
      <button type="button" className="btn-outline px-3 py-1" disabled={month <= min} onClick={() => setMonth(addMonths(month, -1))}>‹</button>
      <button type="button" className="btn-outline px-3 py-1" onClick={() => setMonth(addMonths(month, 1))}>›</button>
    </div>
  );
}
