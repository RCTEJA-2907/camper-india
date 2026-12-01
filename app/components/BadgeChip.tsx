import { Clapperboard, Crown, Flag, Footprints, Lock, Map, PenLine, Route, Trophy } from "lucide-react";
import type { Badge } from "@/lib/badges";

const ICONS = { flag: Flag, pen: PenLine, video: Clapperboard, trophy: Trophy, map: Map, crown: Crown, footprints: Footprints, circuit: Route } as const;

export function BadgeChip({ badge }: { badge: Badge }) {
  const Icon = ICONS[badge.icon];
  return (
    <div className={`flex items-center gap-3 rounded-2xl p-3 ring-1 ${badge.earned ? "bg-white ring-stone-900/[0.06]" : "bg-stone-50 ring-stone-200"}`}>
      <span
        className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-full text-white shadow-md ${
          badge.earned ? `bg-gradient-to-br ${badge.tone}` : "bg-stone-300"
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={2.4} />
        {!badge.earned && (
          <span className="absolute -right-0.5 -bottom-0.5 grid h-5 w-5 place-items-center rounded-full bg-white text-stone-500 ring-1 ring-stone-200">
            <Lock className="h-3 w-3" />
          </span>
        )}
      </span>
      <span className="min-w-0">
        <span className={`block text-sm leading-tight font-bold ${badge.earned ? "text-stone-900" : "text-stone-500"}`}>{badge.name}</span>
        <span className="block text-xs text-stone-500">{badge.detail}</span>
        {!badge.earned && badge.progress && <span className="mt-0.5 block text-xs font-bold text-brand-600">{badge.progress}</span>}
      </span>
    </div>
  );
}
