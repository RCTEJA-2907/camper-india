import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import { isUnread, type QuoteRow } from "@/lib/builder-queries";
import { TIMELINE_LABEL, lakh, vehicleShort } from "@/lib/builders";
import { Avatar } from "../components/Avatar";
import { QuoteStatus } from "../components/QuoteStatus";

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${Math.max(m, 1)} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
};

/** Quote requests, as the builder sees them (who's asking) or as the requester sees them (which builder). */
export function QuoteList({ rows, side, empty }: { rows: QuoteRow[]; side: "builder" | "requester"; empty: React.ReactNode }) {
  if (!rows.length) return <p className="card text-center text-stone-500">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map(({ quote: q, ...r }) => {
        const unread = isUnread(q, side);
        return (
          <li key={q.id}>
            <Link href={`/quotes/${q.id}`} className={`group flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 transition hover:ring-stone-900 ${unread ? "ring-brand-300 shadow-[0_8px_24px_-16px_rgba(240,77,20,0.6)]" : "ring-stone-900/[0.06]"}`}>
              {side === "builder" ? (
                <Avatar name={r.requesterName} />
              ) : r.builderCover ? (
                <img src={r.builderCover} alt="" className="h-12 w-14 shrink-0 rounded-xl object-cover" />
              ) : (
                <Avatar name={r.builderName} />
              )}
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{side === "builder" ? r.requesterName : r.builderName}</span>
                  <QuoteStatus status={q.status} />
                  {unread && <span className="h-2 w-2 rounded-full bg-brand-500" title="New activity" />}
                </p>
                <p className="mt-0.5 truncate text-sm text-stone-600">
                  {vehicleShort(q.baseVehicle)} · sleeps {q.sleeps ?? "?"}{q.budget ? ` · up to ${lakh(q.budget)}` : ""} · {TIMELINE_LABEL[q.timeline] ?? q.timeline}
                </p>
                <p className="mt-0.5 flex items-center gap-3 text-xs text-stone-400">
                  {(side === "builder" ? q.city : r.builderCity) && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {side === "builder" ? q.city : r.builderCity}</span>}
                  <span>{ago(q.updatedAt)}</span>
                  {q.quotedAmount && <span className="font-bold text-stone-700">Quoted {lakh(q.quotedAmount)}</span>}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-stone-300 group-hover:text-stone-900" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
