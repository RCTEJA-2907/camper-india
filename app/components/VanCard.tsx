import Link from "next/link";
import type { VanCard as VanCardT } from "@/lib/queries";
import { inr } from "@/lib/pricing";
import { Stars } from "./Stars";

export function VanCard({ van }: { van: VanCardT }) {
  return (
    <Link href={`/vans/${van.id}`} className="group overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm hover:shadow-md">
      <div className="aspect-[4/3] bg-stone-200">
        {van.cover && <img src={van.cover} alt="" className="h-full w-full object-cover transition group-hover:scale-[1.02]" />}
      </div>
      <div className="space-y-1 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight">{van.title}</h3>
          <Stars rating={van.rating} count={van.review_count} />
        </div>
        <p className="text-sm text-stone-500">
          {van.city}{van.state ? `, ${van.state}` : ""} · {van.type} · sleeps {van.sleeps}
        </p>
        <p className="pt-1 text-sm">
          <span className="text-base font-bold">{inr(van.price_per_day)}</span>
          <span className="text-stone-500"> /day · {van.km_per_day} km/day free</span>
        </p>
      </div>
    </Link>
  );
}
