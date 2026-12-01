const STYLE: Record<string, string> = {
  requested: "bg-amber-100 text-amber-800",
  accepted: "bg-green-100 text-green-800",
  completed: "bg-sky-100 text-sky-800",
  declined: "bg-red-100 text-red-700",
  cancelled: "bg-stone-200 text-stone-600",
};
const LABEL: Record<string, string> = { accepted: "confirmed" };

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STYLE[status] ?? ""}`}>
      {LABEL[status] ?? status}
    </span>
  );
}
