const STYLE: Record<string, string> = {
  requested: "bg-amber-50 text-amber-800 ring-amber-200",
  accepted: "bg-forest-50 text-forest-800 ring-forest-100",
  completed: "bg-indigo-50 text-indigo-800 ring-indigo-100",
  declined: "bg-rose-50 text-rose-700 ring-rose-100",
  cancelled: "bg-stone-100 text-stone-600 ring-stone-200",
};
const DOT: Record<string, string> = {
  requested: "bg-amber-500 animate-pulse",
  accepted: "bg-teal-500",
  completed: "bg-indigo-500",
  declined: "bg-rose-500",
  cancelled: "bg-stone-400",
};
const LABEL: Record<string, string> = { accepted: "confirmed" };

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 align-middle font-sans text-xs font-bold tracking-normal capitalize ring-1 ${STYLE[status] ?? ""}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[status] ?? "bg-stone-400"}`} />
      {LABEL[status] ?? status}
    </span>
  );
}
