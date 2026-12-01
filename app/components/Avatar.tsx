const GRADIENTS = [
  "from-orange-400 to-rose-500",
  "from-teal-400 to-cyan-600",
  "from-violet-500 to-fuchsia-500",
  "from-amber-400 to-orange-600",
  "from-sky-400 to-indigo-500",
  "from-lime-400 to-emerald-600",
];

/** Initials in a colour picked from the name, so the same person always looks the same. */
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const dims = size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-14 w-14 text-lg" : "h-11 w-11 text-sm";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white shadow-sm ring-2 ring-white ${dims} ${GRADIENTS[hash % GRADIENTS.length]}`}
    >
      {initials}
    </span>
  );
}
