import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function BuilderCta() {
  return (
    <section className="bg-night relative overflow-hidden rounded-3xl px-6 py-10 text-white sm:px-12 sm:py-14">
      <WorkshopArt />
      <div className="relative max-w-xl space-y-3">
        <p className="text-xs font-bold tracking-[0.14em] text-brand-300 uppercase">For builders</p>
        <h2 className="text-3xl font-extrabold sm:text-4xl">Build campervans? Get your next customers here.</h2>
        <p className="text-white/80">List your workshop free. Show your builds, and get quote requests from people across India who already know what they want.</p>
        <Link href="/builders/join" className="btn mt-2">List your workshop <ArrowRight className="h-4 w-4" /></Link>
      </div>
    </section>
  );
}

export function WorkshopArt() {
  return (
    <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={(i * 397) % 1440} cy={(i * 131) % 200} r={i % 3 === 0 ? 1.5 : 0.8} fill="#fff" opacity={0.2 + ((i * 7) % 10) / 25} />
      ))}
      <circle cx="1180" cy="250" r="180" fill="#ff6a2b" opacity="0.18" />
      <g transform="translate(960 255)" opacity="0.55">
        <rect x="0" y="0" width="300" height="110" rx="22" fill="#3a2a6b" />
        <rect x="200" y="20" width="80" height="44" rx="8" fill="#ffb347" opacity="0.7" />
        <rect x="30" y="20" width="70" height="44" rx="8" fill="#ffb347" opacity="0.35" />
        <rect x="115" y="20" width="70" height="44" rx="8" fill="#ffb347" opacity="0.35" />
        <path d="M30 -10 h120 v10 h-120z" fill="#ff8a2b" />
        <circle cx="70" cy="115" r="26" fill="#120f22" /><circle cx="240" cy="115" r="26" fill="#120f22" />
        <circle cx="70" cy="115" r="10" fill="#4c2a85" /><circle cx="240" cy="115" r="10" fill="#4c2a85" />
      </g>
      <path d="M0 400 Q360 370 720 395 T1440 385 V420 H0Z" fill="#1d1833" />
    </svg>
  );
}
