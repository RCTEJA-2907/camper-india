"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, addMonths, fmtDate } from "@/lib/dates";
import type { CalendarRange } from "@/lib/types";

export type DayTone = "booked" | "requested" | "blocked" | "past" | "free";

export const TONE_STYLE: Record<DayTone, string> = {
  booked: "bg-forest-600 text-white font-bold",
  requested: "bg-amber-300 text-amber-950 font-bold",
  blocked: "bg-[repeating-linear-gradient(135deg,#e7e5e4_0_4px,#f5f5f4_4px_8px)] text-stone-400 line-through",
  past: "text-stone-300",
  free: "text-stone-900 font-semibold hover:ring-2 hover:ring-ink-900",
};

const SWATCH: Record<DayTone | "selected", string> = {
  booked: "bg-forest-600",
  requested: "bg-amber-300",
  blocked: "bg-[repeating-linear-gradient(135deg,#d6d3d1_0_3px,#f5f5f4_3px_6px)]",
  past: "bg-stone-100",
  free: "bg-white ring-1 ring-stone-300",
  selected: "bg-ink-900",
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
  hideTitle?: boolean;
}

export function MonthTitle({ month }: { month: string }) {
  return <p className="font-display text-base font-bold">{fmtDate(month, { month: "long", year: "numeric" })}</p>;
}

export function MonthCalendar({ month, tone, title, selected, onDayClick, hideTitle }: Props) {
  const first = month;
  const next = addMonths(month, 1);
  const lead = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7; // Monday-first
  const days: string[] = [];
  for (let d = first; d < next; d = addDays(d, 1)) days.push(d);

  return (
    <div>
      {!hideTitle && <div className="mb-3 text-center"><MonthTitle month={month} /></div>}
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {WEEKDAYS.map((w) => <div key={w} className="pb-1 text-[11px] font-bold text-stone-400">{w}</div>)}
        {Array.from({ length: lead }).map((_, i) => <div key={"x" + i} />)}
        {days.map((d) => {
          const t = tone(d);
          const sel = selected?.(d);
          const clickable = onDayClick && t !== "past";
          const edge = sel === "start" || sel === "end";
          return (
            <div
              key={d}
              className={`px-0.5 ${sel === "inside" ? "bg-brand-100" : ""} ${sel === "start" ? "rounded-l-full bg-gradient-to-r from-transparent from-50% to-brand-100 to-50%" : ""} ${
                sel === "end" ? "rounded-r-full bg-gradient-to-l from-transparent from-50% to-brand-100 to-50%" : ""
              }`}
            >
              <button
                type="button"
                data-date={d}
                title={title?.(d)}
                disabled={!clickable}
                onClick={() => onDayClick?.(d)}
                className={`mx-auto flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-sm transition ${
                  edge ? "!bg-ink-900 font-bold !text-white !no-underline" : sel === "inside" ? "!bg-transparent font-semibold !text-brand-800" : TONE_STYLE[t]
                } ${clickable ? "cursor-pointer" : "cursor-default"}`}
              >
                {Number(d.slice(8))}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Legend({ items }: { items: [DayTone | "selected", string][] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-stone-600">
      {items.map(([t, label]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className={`inline-block h-3.5 w-3.5 rounded-full ${SWATCH[t]}`} />
          {label}
        </span>
      ))}
    </div>
  );
}

export function MonthNav({ month, setMonth, min, children }: { month: string; setMonth: (m: string) => void; min: string; children?: React.ReactNode }) {
  const cls = "grid h-9 w-9 cursor-pointer place-items-center rounded-full ring-1 ring-stone-300 transition hover:bg-stone-100 hover:ring-stone-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <div className="flex items-center justify-between">
      <button type="button" aria-label="Previous month" className={cls} disabled={month <= min} onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft className="h-4 w-4" /></button>
      {children}
      <button type="button" aria-label="Next month" className={cls} onClick={() => setMonth(addMonths(month, 1))}><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}
