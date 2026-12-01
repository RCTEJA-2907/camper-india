import Link from "next/link";
import { Award, Flag, Map, PenLine } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { listCircuits } from "@/lib/community";
import { CircuitCard } from "../components/CircuitCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Campervan circuits · Camper India" };

export default async function CircuitsPage() {
  const user = await currentUser();
  const all = await listCircuits(user?.id);
  const mine = all.filter((c) => c.following);
  const stops = all.reduce((s, c) => s + c.stopCount, 0);

  return (
    <div className="space-y-12">
      <section className="bg-night relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden text-white sm:-mt-10">
        <svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full opacity-60" aria-hidden>
          <path d="M-20 330 C 200 200, 360 380, 560 260 S 900 120, 1080 240 S 1340 300, 1460 160" fill="none" stroke="#ff8547" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
          {[[120, 268], [560, 260], [1080, 240], [1380, 214]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="9" fill="#1d1833" stroke="#ffb347" strokeWidth="3" />
          ))}
        </svg>
        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-14 sm:px-6 sm:pt-20 sm:pb-20">
          <p className="eyebrow !text-brand-300">Campervan circuits</p>
          <h1 className="mt-3 max-w-3xl text-4xl leading-[1.05] font-extrabold sm:text-6xl">
            India&apos;s great road trips, <span className="text-sunset">one stop at a time</span>
          </h1>
          <p className="mt-5 max-w-xl text-white/75 sm:text-lg">
            Hand-picked routes past the country&apos;s most famous places. Follow a circuit, check in at each stop, and earn its badge when you finish.
          </p>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-white/70">
            <span><b className="text-white">{all.length}</b> circuits</span>
            <span><b className="text-white">{stops}</b> famous stops</span>
            <span><b className="text-white">{all.reduce((s, c) => s + c.finishers, 0)}</b> finishers so far</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Map, t: "Pick a circuit", d: "Each route comes with the stops, the best season, road tips and where to park the van overnight." },
          { icon: Flag, t: "Check in as you go", d: "Tap 'I've been here' at each stop. Places shared by two circuits count for both." },
          { icon: Award, t: "Earn the badge", d: "Finish every stop to earn the circuit's badge, then share the trip as a story." },
        ].map((s) => (
          <div key={s.t} className="card flex gap-4 !p-5">
            <span className="bg-sunset grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white"><s.icon className="h-5 w-5" /></span>
            <div>
              <p className="font-bold">{s.t}</p>
              <p className="text-sm text-stone-600">{s.d}</p>
            </div>
          </div>
        ))}
      </section>

      {mine.length > 0 && (
        <section className="space-y-5">
          <div>
            <p className="eyebrow">On the road</p>
            <h2 className="section-title mt-1">Your circuits</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((c) => <CircuitCard key={c.id} c={c} />)}
          </div>
        </section>
      )}

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Where to next</p>
            <h2 className="section-title mt-1">{mine.length ? "More circuits" : "All circuits"}</h2>
          </div>
          <Link href="/stories" className="btn-outline"><PenLine className="h-4 w-4" /> Read travellers&apos; stories</Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {all.filter((c) => !c.following).map((c) => <CircuitCard key={c.id} c={c} />)}
        </div>
      </section>
    </div>
  );
}
