import Link from "next/link";
import { BedDouble, EyeOff, Hammer } from "lucide-react";
import type { VanCard } from "@/lib/queries";
import { inr } from "@/lib/pricing";

/** A van on a builder's page: says whether it can be rented or is a showcase build. */
export function BuildVanCard({ van }: { van: VanCard }) {
  return (
    <Link href={`/vans/${van.id}`} className="group block">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-stone-200 shadow-[0_12px_30px_-18px_rgba(28,25,23,0.5)]">
        {van.cover ? (
          <img src={van.cover} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <Hammer className="absolute inset-0 m-auto h-10 w-10 text-stone-400" />
        )}
        <span className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${van.forRent ? "bg-forest-600 text-white" : "bg-white/95 text-violet-700"}`}>
          {van.forRent ? `For rent · ${inr(van.pricePerDay)}/day` : "Showcase build"}
        </span>
        {van.hiddenAt && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            <EyeOff className="h-3.5 w-3.5" /> Hidden by Camper India
          </span>
        )}
      </div>
      <div className="mt-2.5 px-0.5">
        <h3 className="font-sans leading-snug font-bold tracking-normal group-hover:text-brand-600">{van.title}</h3>
        <p className="mt-0.5 flex items-center gap-3 text-sm text-stone-500">
          <span>{[van.make, van.model].filter(Boolean).join(" ") || van.type}{van.year ? ` · ${van.year}` : ""}</span>
          <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" /> Sleeps {van.sleeps}</span>
        </p>
      </div>
    </Link>
  );
}
