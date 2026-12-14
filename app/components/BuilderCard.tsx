import Link from "next/link";
import { BadgeCheck, Clock, Hammer, MapPin } from "lucide-react";
import type { BuilderCard as BuilderCardT } from "@/lib/builder-queries";
import { SERVICE_LABEL, priceRange, vehicleShort } from "@/lib/builders";

export function BuilderCard({ b }: { b: BuilderCardT }) {
  const price = priceRange(b.priceFrom, b.priceTo);
  return (
    <Link href={`/builders/${b.slug}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-ink-800 to-ink-700 shadow-[0_12px_30px_-18px_rgba(28,25,23,0.5)]">
        {b.cover ? (
          <img src={b.cover} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <Hammer className="absolute inset-0 m-auto h-14 w-14 text-white/25" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
        {b.verified && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-forest-700 shadow-sm">
            <BadgeCheck className="h-3.5 w-3.5" /> Verified builder
          </span>
        )}
        {!b.claimed && (
          <span className="absolute top-3 left-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">Unclaimed</span>
        )}
        {b.photos > 0 && (
          <span className="absolute top-3 right-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">{b.photos} build photo{b.photos === 1 ? "" : "s"}</span>
        )}
        {price && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-stone-900 shadow-sm">{price}</span>
        )}
      </div>
      <div className="mt-3 space-y-1 px-0.5">
        <h3 className="font-sans leading-snug font-bold tracking-normal text-stone-900 group-hover:text-brand-600">{b.name}</h3>
        {b.tagline && <p className="line-clamp-1 text-sm text-stone-600">{b.tagline}</p>}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-500">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {b.city}{b.state ? `, ${b.state}` : ""}</span>
          {b.leadWeeks && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> ~{b.leadWeeks} weeks</span>}
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1.5">
          {b.kind !== "builder" && (
            <span className="rounded-full bg-forest-50 px-2 py-0.5 text-[11px] font-semibold text-forest-700">{b.kind === "rental" ? "Rentals" : "Builds + rentals"}</span>
          )}
          {b.services.slice(0, 2).map((s) => (
            <span key={s} className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">{SERVICE_LABEL[s] ?? s}</span>
          ))}
          {b.baseVehicles.slice(0, 2).map((v) => (
            <span key={v} className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">{vehicleShort(v)}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}
