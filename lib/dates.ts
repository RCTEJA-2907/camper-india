// Date helpers on ISO "YYYY-MM-DD" strings. Ranges are [start, end): end is the drop-off day.
// Pure functions so client components can use them too.

export const TZ = "Asia/Kolkata";

export function todayIso(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: TZ });
}

const toUtc = (d: string) => new Date(d + "T00:00:00Z");
const fromUtc = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(d: string, n: number): string {
  const x = toUtc(d);
  x.setUTCDate(x.getUTCDate() + n);
  return fromUtc(x);
}

export function daysBetween(start: string, end: string): number {
  return Math.round((toUtc(end).getTime() - toUtc(start).getTime()) / 86_400_000);
}

/** Every day in [start, end). */
export function eachDay(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = start; d < end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function monthStart(d: string): string {
  return d.slice(0, 8) + "01";
}

export function addMonths(month: string, n: number): string {
  const x = toUtc(monthStart(month));
  x.setUTCMonth(x.getUTCMonth() + n);
  return fromUtc(x);
}

export function fmtDate(d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }): string {
  return toUtc(d).toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });
}

export function fmtRange(start: string, end: string): string {
  return `${fmtDate(start)} → ${fmtDate(end, { day: "numeric", month: "short", year: "numeric" })}`;
}
