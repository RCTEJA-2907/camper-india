import { Star } from "lucide-react";

export function Stars({ rating, count }: { rating: number | null; count?: number }) {
  if (!rating)
    return <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">New</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      <Star className="h-3.5 w-3.5 fill-current text-stone-900" /> {rating.toFixed(1)}
      {count !== undefined && <span className="font-normal text-stone-500">({count})</span>}
    </span>
  );
}
