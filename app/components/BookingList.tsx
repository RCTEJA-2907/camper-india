import Link from "next/link";
import type { BookingRow } from "@/lib/queries";
import { daysBetween, fmtRange } from "@/lib/dates";
import { inr } from "@/lib/pricing";
import { StatusBadge } from "./StatusBadge";

export function BookingList({ rows, viewer, empty }: { rows: BookingRow[]; viewer: "host" | "renter"; empty: string }) {
  if (!rows.length) return <p className="card text-stone-500">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map(({ booking: b, ...r }) => (
        <li key={b.id}>
          <Link href={`/bookings/${b.id}`} className="card flex items-center gap-4 p-3 hover:border-brand-500">
            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-200">
              {r.cover && <img src={r.cover} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {viewer === "host" ? r.renterName : r.vanTitle}
                {viewer === "host" && <span className="font-normal text-stone-500"> · {r.vanTitle}</span>}
              </p>
              <p className="text-sm text-stone-500">
                {fmtRange(b.startDate, b.endDate)} · {daysBetween(b.startDate, b.endDate)} days · {b.guests} guests
                {viewer === "renter" && <> · {r.vanCity}</>}
              </p>
            </div>
            <div className="text-right">
              <StatusBadge status={b.status} />
              <p className="mt-1 text-sm font-semibold">{inr(b.finalTotal ?? b.quotedTotal)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Tabs({ tabs, active, base }: { tabs: { key: string; label: string; count: number }[]; active: string; base: string }) {
  return (
    <nav className="flex flex-wrap gap-2">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={`${base}?tab=${t.key}`}
          className={`rounded-full px-3 py-1 text-sm ${t.key === active ? "bg-stone-900 text-white" : "bg-white ring-1 ring-stone-200 hover:bg-stone-100"}`}
        >
          {t.label} <span className="opacity-60">{t.count}</span>
        </Link>
      ))}
    </nav>
  );
}
