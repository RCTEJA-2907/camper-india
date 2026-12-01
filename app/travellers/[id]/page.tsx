import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, MapPin, PenLine } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { travellerProfile } from "@/lib/community";
import { Avatar } from "@/app/components/Avatar";
import { BadgeChip } from "@/app/components/BadgeChip";
import { CircuitCard } from "@/app/components/CircuitCard";
import { StoryCard } from "@/app/components/StoryCard";

export const dynamic = "force-dynamic";

export default async function TravellerPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const p = Number.isInteger(id) && id > 0 ? await travellerProfile(id) : null;
  if (!p) notFound();
  const me = (await currentUser())?.id === id;
  const earned = p.badges.filter((b) => b.earned);
  const locked = p.badges.filter((b) => !b.earned);

  return (
    <div className="space-y-12">
      <section className="bg-night relative overflow-hidden rounded-3xl p-6 text-white sm:p-10">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={p.user.name} size="lg" />
          <div className="flex-1">
            <h1 className="text-3xl font-extrabold sm:text-4xl">{p.user.name}</h1>
            <p className="flex items-center gap-1 text-white/70">
              {p.user.city && <><MapPin className="h-4 w-4" /> {p.user.city} · </>}
              {p.user.role === "host" ? "Host & traveller" : "Traveller"}
            </p>
          </div>
          {me && <Link href="/stories/new" className="btn"><PenLine className="h-4 w-4" /> Write a story</Link>}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [p.stats.checkins, "places visited"],
            [p.stats.states, p.stats.states === 1 ? "state" : "states"],
            [p.following.filter((c) => c.completedAt).length, "circuits completed"],
            [earned.length, earned.length === 1 ? "badge" : "badges"],
          ].map(([n, l]) => (
            <div key={l} className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
              <p className="font-display text-3xl font-extrabold">{n}</p>
              <p className="text-sm text-white/70">{l}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <p className="eyebrow">Achievements</p>
          <h2 className="section-title mt-1 flex items-center gap-2"><Award className="h-6 w-6 text-brand-500" /> Badges</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {earned.map((b) => <BadgeChip key={b.key} badge={b} />)}
          {locked.map((b) => <BadgeChip key={b.key} badge={b} />)}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="section-title">Circuits</h2>
        {p.following.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{p.following.map((c) => <CircuitCard key={c.id} c={c} progressLabel={me ? "Your progress" : "Progress"} />)}</div>
        ) : (
          <div className="card py-10 text-center text-stone-500">
            Not following any circuits yet. {me && <Link href="/circuits" className="font-semibold text-brand-600 hover:underline">Pick your first one</Link>}
          </div>
        )}
      </section>

      <section className="space-y-5">
        <h2 className="section-title">Stories</h2>
        {p.stories.length ? (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{p.stories.map((s) => <StoryCard key={s.id} s={s} />)}</div>
        ) : (
          <div className="card py-10 text-center text-stone-500">No stories yet.</div>
        )}
      </section>
    </div>
  );
}
