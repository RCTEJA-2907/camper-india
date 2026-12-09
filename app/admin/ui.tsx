import Link from "next/link";
import { Search } from "lucide-react";
import { TZ } from "@/lib/dates";

// Small building blocks shared by the admin pages.

export const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "2-digit", hour: "numeric", minute: "2-digit" }) : "–";

export function ago(iso: string | null | undefined) {
  if (!iso) return "never";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return when(iso).split(",")[0];
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-stone-500">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

/** A GET search box with optional filter chips. Keeps the other query params. */
export function Filters({ q, placeholder, chips, active, param = "v" }: {
  q?: string; placeholder: string; chips?: { value: string; label: string; count?: number }[]; active?: string; param?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {placeholder && <form className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input name="q" defaultValue={q} placeholder={placeholder} className="input pl-9" />
        {active && <input type="hidden" name={param} value={active} />}
      </form>}
      {chips?.map((c) => {
        const on = (active ?? "") === c.value;
        const qs = new URLSearchParams({ ...(q ? { q } : {}), ...(c.value ? { [param]: c.value } : {}) }).toString();
        return (
          <Link key={c.value} href={qs ? `?${qs}` : "?"} className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition ${on ? "bg-ink-900 text-white ring-ink-900" : "bg-white text-stone-600 ring-stone-200 hover:ring-stone-900"}`}>
            {c.label}{c.count !== undefined ? ` · ${c.count}` : ""}
          </Link>
        );
      })}
    </div>
  );
}

export function Pill({ tone = "stone", children, title }: { tone?: "stone" | "rose" | "green" | "amber" | "violet" | "sky"; children: React.ReactNode; title?: string }) {
  const t = {
    stone: "bg-stone-100 text-stone-700 ring-stone-200",
    rose: "bg-rose-50 text-rose-700 ring-rose-200",
    green: "bg-forest-50 text-forest-800 ring-forest-100",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    violet: "bg-violet-50 text-violet-700 ring-violet-200",
    sky: "bg-sky-50 text-sky-700 ring-sky-200",
  }[tone];
  return <span title={title} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ring-1 ${t}`}>{children}</span>;
}

/** The "Hidden" pill with its reason on hover, plus the reason underneath. */
export function HiddenTag({ at, reason }: { at: string | null; reason: string | null }) {
  if (!at) return null;
  return (
    <div className="mt-1 space-y-0.5">
      <Pill tone="rose" title={reason ?? undefined}>Hidden {ago(at)}</Pill>
      {reason && <p className="max-w-xs text-xs text-rose-700">{reason}</p>}
    </div>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-stone-900/[0.06]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-stone-100 bg-stone-50/70 text-[11px] font-bold tracking-wider text-stone-500 uppercase">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-stone-100 align-top [&_td]:px-4 [&_td]:py-3">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-10 text-center text-sm text-stone-500">Nothing here.</p>}
    </div>
  );
}

export const UserLink = ({ id, name }: { id: number; name: string }) => (
  <Link href={`/admin/users/${id}`} className="font-semibold text-stone-900 hover:text-brand-600 hover:underline">{name}</Link>
);

export const sp = async (p: Promise<Record<string, string | undefined>>) => {
  const s = await p;
  return { q: s.q?.trim() || undefined, v: (s.v === "hidden" || s.v === "visible" ? s.v : undefined) as "hidden" | "visible" | undefined, status: s.status || undefined, role: s.role || undefined };
};
