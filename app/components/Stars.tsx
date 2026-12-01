export function Stars({ rating, count }: { rating: number | null; count?: number }) {
  if (!rating) return <span className="text-xs text-stone-400">New</span>;
  return (
    <span className="text-sm">
      <span className="text-amber-500">★</span> {rating.toFixed(1)}
      {count !== undefined && <span className="text-stone-400"> ({count})</span>}
    </span>
  );
}
