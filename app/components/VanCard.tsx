import Link from "next/link";
import { BedDouble, EyeOff, MapPin } from "lucide-react";
import type { VanCard as VanCardT } from "@/lib/queries";
import { VAN_TYPES } from "@/lib/facilities";
import { inr } from "@/lib/pricing";
import { Stars } from "./Stars";

export function VanCard({ van }: { van: VanCardT }) {
  const type = VAN_TYPES.find((t) => t.key === van.type)?.label ?? van.type;
  return (
    <Link href={`/vans/${van.id}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-stone-200 shadow-[0_12px_30px_-18px_rgba(28,25,23,0.5)]">
        {van.cover && (
          <img src={van.cover} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" />
        <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-stone-900 shadow-sm backdrop-blur">
          {type}
        </span>
        <span className="absolute bottom-3 left-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
          {van.kmPerDay} km/day free
        </span>
        {van.hiddenAt && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            <EyeOff className="h-3.5 w-3.5" /> Hidden by Camper India
          </span>
        )}
      </div>
      <div className="mt-3 space-y-0.5 px-0.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-sans leading-snug font-bold tracking-normal text-stone-900 group-hover:text-brand-600">{van.title}</h3>
          <span className="shrink-0 pt-0.5"><Stars rating={van.rating} count={van.reviewCount} /></span>
        </div>
        <p className="flex items-center gap-1 text-sm text-stone-500">
          <MapPin className="h-3.5 w-3.5" /> {van.city}{van.state ? `, ${van.state}` : ""}
        </p>
        <p className="flex items-center gap-1 text-sm text-stone-500">
          <BedDouble className="h-3.5 w-3.5" /> Sleeps {van.sleeps}
        </p>
        <p className="pt-1.5">
          <span className="text-lg font-extrabold">{inr(van.pricePerDay)}</span>
          <span className="text-sm text-stone-500"> / day</span>
        </p>
      </div>
    </Link>
  );
}
