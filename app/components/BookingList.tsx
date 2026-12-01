import Link from "next/link";
import { CalendarDays, ChevronRight, Inbox, MapPin, Users } from "lucide-react";
import type { BookingRow } from "@/lib/queries";
import { daysBetween, fmtRange } from "@/lib/dates";
import { inr } from "@/lib/pricing";
import { StatusBadge } from "./StatusBadge";
import { Avatar } from "./Avatar";

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-stone-200 px-6 py-8 text-stone-500">
      <Inbox className="h-6 w-6 shrink-0 text-stone-300" />
      <p>{children}</p>
    </div>
  );
}

export function BookingList({ rows, viewer, empty }: { rows: BookingRow[]; viewer: "host" | "renter"; empty: string }) {
  if (!rows.length) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="space-y-3">
      {rows.map(({ booking: b, ...r }) => (
        <li key={b.id}>
          <Link
            href={`/bookings/${b.id}`}
            className="group flex items-center gap-4 rounded-2xl bg-white p-3 pr-4 ring-1 ring-stone-900/[0.06] transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-18px_rgba(28,25,23,0.35)] hover:ring-stone-900/15"
          >
            <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-200 sm:w-32">
              {r.cover && <img src={r.cover} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                {viewer === "host" && <Avatar name={r.renterName} size="sm" />}
                <p className="truncate font-bold">
                  {viewer === "host" ? r.renterName : r.vanTitle}
                  {viewer === "host" && <span className="font-normal text-stone-500"> · {r.vanTitle}</span>}
                </p>
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-stone-500">
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{fmtRange(b.startDate, b.endDate)} · {daysBetween(b.startDate, b.endDate)} days</span>
                <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{b.guests}</span>
                {viewer === "renter" && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{r.vanCity}</span>}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5 text-right">
              <StatusBadge status={b.status} />
              <p className="font-display text-lg font-extrabold">{inr(b.finalTotal ?? b.quotedTotal)}</p>
            </div>
            <ChevronRight className="hidden h-5 w-5 shrink-0 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-stone-900 sm:block" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Tabs({ tabs, active, base }: { tabs: { key: string; label: string; count: number }[]; active: string; base: string }) {
  return (
    <nav className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [scrollbar-width:none]">
      <div className="inline-flex gap-1 rounded-2xl bg-stone-200/60 p-1">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`${base}?tab=${t.key}`}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${
              t.key === active ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-1.5 text-xs font-bold ${t.key === active ? "bg-brand-500 text-white" : "bg-stone-300/70 text-stone-600"}`}>{t.count}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function PageHeader({ eyebrow, title, sub, children }: { eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-stone-500">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
