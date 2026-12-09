import { QUOTE_STATUS_LABEL } from "@/lib/builders";

const STYLE: Record<string, string> = {
  new: "bg-amber-50 text-amber-800 ring-amber-200",
  quoted: "bg-sky-50 text-sky-800 ring-sky-100",
  accepted: "bg-forest-50 text-forest-800 ring-forest-100",
  declined: "bg-rose-50 text-rose-700 ring-rose-100",
  closed: "bg-stone-100 text-stone-600 ring-stone-200",
};
const DOT: Record<string, string> = {
  new: "bg-amber-500 animate-pulse",
  quoted: "bg-sky-500",
  accepted: "bg-teal-500",
  declined: "bg-rose-500",
  closed: "bg-stone-400",
};

export function QuoteStatus({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 align-middle font-sans text-xs font-bold tracking-normal whitespace-nowrap ring-1 ${STYLE[status] ?? ""}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[status] ?? "bg-stone-400"}`} />
      {QUOTE_STATUS_LABEL[status] ?? status}
    </span>
  );
}
