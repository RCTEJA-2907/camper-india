export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="bg-sunset grid h-9 w-9 place-items-center rounded-xl shadow-[0_6px_14px_-6px_rgba(240,77,20,0.7)]">
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden>
          <path d="M3 21 L11 11 L15 16 L19 10 L29 21Z" fill="#fff" opacity=".35" />
          <path d="M5 23 V15.5 Q5 13 7.5 13 H19 Q21 13 22.3 15 L25.5 19 Q27 19.6 27 21.5 V23Z" fill="#fff" />
          <rect x="8" y="15" width="5" height="3.2" rx="1" fill="#f04d14" />
          <rect x="14.5" y="15" width="4.5" height="3.2" rx="1" fill="#f04d14" />
          <circle cx="10" cy="23.5" r="2.6" fill="#1d1833" />
          <circle cx="22" cy="23.5" r="2.6" fill="#1d1833" />
        </svg>
      </span>
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        camper<span className="text-brand-500">india</span>
      </span>
    </span>
  );
}
