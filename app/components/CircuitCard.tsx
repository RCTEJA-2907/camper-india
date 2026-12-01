import Link from "next/link";
import { CalendarDays, Gauge, MapPin, Trophy } from "lucide-react";
import type { CircuitCard as CircuitCardT } from "@/lib/community";

export const DIFFICULTY = { easy: "Easy", moderate: "Moderate", challenging: "Challenging" } as const;

export function CircuitCard({ c, progressLabel = "Your progress" }: { c: CircuitCardT; progressLabel?: string }) {
  const pct = c.stopCount ? Math.round((c.done / c.stopCount) * 100) : 0;
  return (
    <Link href={`/circuits/${c.slug}`} className="group card flex flex-col overflow-hidden !p-0 transition hover:-translate-y-1">
      <div className={`relative aspect-[16/10] overflow-hidden bg-gradient-to-br ${c.tone}`}>
        {c.coverUrl && <img src={c.coverUrl} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-stone-900 shadow-sm">{c.region}</span>
        {c.completedAt && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-forest-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
            <Trophy className="h-3.5 w-3.5" /> Completed
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <h3 className="text-2xl leading-tight font-extrabold">{c.title}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-white/85">{c.tagline}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4 text-brand-500" />{c.days} days</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4 text-brand-500" />{c.stopCount} stops</span>
          <span className="inline-flex items-center gap-1"><Gauge className="h-4 w-4 text-brand-500" />{c.distanceKm.toLocaleString("en-IN")} km</span>
        </div>
        <p className="text-xs text-stone-500">
          {DIFFICULTY[c.difficulty]} · {c.bestSeason} · {c.travellers} traveller{c.travellers === 1 ? "" : "s"}
        </p>
        {c.following && (
          <div className="mt-auto">
            <div className="mb-1 flex justify-between text-xs font-bold">
              <span className="text-stone-700">{progressLabel}</span>
              <span className="text-forest-700">{c.done} / {c.stopCount}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-stone-100">
              <div className="h-full rounded-full bg-gradient-to-r from-forest-500 to-forest-600" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}
