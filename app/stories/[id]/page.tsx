import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, Heart, Pencil, PenLine, Route, Trash2, Trophy } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getStory, listStories } from "@/lib/community";
import { parseStory, readingMinutes } from "@/lib/youtube";
import { fmtDate } from "@/lib/dates";
import { deleteStory, toggleCheer } from "@/app/community-actions";
import { Avatar } from "@/app/components/Avatar";
import { StoryCard, storyCover } from "@/app/components/StoryCard";
import { VanCard } from "@/app/components/VanCard";
import { YouTube } from "@/app/components/YouTube";
import { SubmitButton } from "@/app/components/forms";

import { HiddenNotice } from "@/app/components/HiddenNotice";
import { isAdmin } from "@/lib/admin";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return {};
  const s = await db.query.stories.findFirst({ where: eq(schema.stories.id, id) });
  if (!s || s.hiddenAt) return {};
  return {
    title: `${s.title} · Camper India`,
    description: (s.excerpt || s.body).replace(/\s+/g, " ").slice(0, 160),
    alternates: { canonical: `/stories/${s.id}` },
    openGraph: { type: "article", title: s.title },
  };
}

const monthLabel = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export default async function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  const data = await getStory(Number((await params).id), user?.id);
  if (!data) notFound();
  const { story: s, author, circuit, van, cheers, cheered } = data;
  const mine = user?.id === s.authorId;
  const admin = await isAdmin();
  // Hidden by the team: only the author and admins can still open it.
  if (s.hiddenAt && !mine && !admin) notFound();
  const blocks = parseStory(s.body);
  const { src: cover } = storyCover({ ...s, circuitCover: circuit?.coverUrl ?? null });
  const more = (await listStories({ circuitId: s.circuitId ?? undefined, limit: 4 })).filter((x) => x.id !== s.id).slice(0, 3);

  return (
    <article className="space-y-10">
      {s.hiddenAt && <HiddenNotice what="story" reason={s.hiddenReason} admin={!mine} />}
      <header className="mx-auto max-w-3xl space-y-5 text-center">
        {circuit && (
          <Link href={`/circuits/${circuit.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold tracking-wide text-brand-700 uppercase ring-1 ring-brand-100 hover:bg-brand-100">
            <Route className="h-3.5 w-3.5" /> {circuit.title}
          </Link>
        )}
        <h1 className="text-3xl leading-tight font-extrabold sm:text-5xl">{s.title}</h1>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-stone-500">
          <Link href={`/travellers/${author.id}`} className="flex items-center gap-2 font-semibold text-stone-900 hover:text-brand-600">
            <Avatar name={author.name} size="sm" /> {author.name}
          </Link>
          <span>{fmtDate(s.createdAt.slice(0, 10), { day: "numeric", month: "short", year: "numeric" })}</span>
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{readingMinutes(s.body)} min read</span>
          {(s.tripDays || s.tripMonth) && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {[s.tripDays && `${s.tripDays}-day trip`, s.tripMonth && monthLabel(s.tripMonth)].filter(Boolean).join(", ")}
            </span>
          )}
        </div>
        {mine && (
          <div className="flex justify-center gap-2">
            <Link href={`/stories/${s.id}/edit`} className="btn-outline !py-2"><Pencil className="h-4 w-4" /> Edit</Link>
            <form action={deleteStory}>
              <input type="hidden" name="storyId" value={s.id} />
              <SubmitButton className="btn-outline !py-2 hover:!border-rose-600 hover:!text-rose-600" pendingText="Deleting…" confirm="Delete this story? This can't be undone."><Trash2 className="h-4 w-4" /> Delete</SubmitButton>
            </form>
          </div>
        )}
      </header>

      {s.videoIds.length > 0 ? (
        <div className="mx-auto max-w-4xl space-y-4">{s.videoIds.map((id) => <YouTube key={id} id={id} title={s.title} />)}</div>
      ) : (
        cover && <img src={cover} alt="" className="mx-auto aspect-[2/1] w-full max-w-5xl rounded-3xl object-cover shadow-[0_30px_60px_-30px_rgba(0,0,0,0.5)]" />
      )}

      <div className="mx-auto max-w-2xl space-y-5 text-[17px] leading-[1.75] text-stone-800">
        {blocks.map((b, i) =>
          b.kind === "h" ? <h2 key={i} className="pt-4 text-2xl font-extrabold text-stone-900">{b.text}</h2>
          : b.kind === "video" ? <div key={i} className="py-2"><YouTube id={b.id} /></div>
          : <p key={i}>{b.text}</p>,
        )}
      </div>

      <div id="cheers" className="mx-auto flex max-w-2xl scroll-mt-24 flex-wrap items-center justify-between gap-4 border-y border-stone-200 py-5">
        <div className="flex items-center gap-3">
          <Avatar name={author.name} />
          <div>
            <p className="font-bold">{author.name}</p>
            <Link href={`/travellers/${author.id}`} className="text-sm text-brand-600 hover:underline">See their circuits and badges</Link>
          </div>
        </div>
        {user ? (
          <form action={toggleCheer}>
            <input type="hidden" name="storyId" value={s.id} />
            <button className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${cheered ? "bg-rose-50 text-rose-600 ring-rose-200" : "bg-white text-stone-700 ring-stone-200 hover:ring-rose-300"}`}>
              <Heart className={`h-4 w-4 ${cheered ? "fill-rose-500 text-rose-500" : ""}`} /> {cheers} {cheers === 1 ? "cheer" : "cheers"}
            </button>
          </form>
        ) : (
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-500"><Heart className="h-4 w-4" /> {cheers} cheers</span>
        )}
      </div>

      {(circuit || van) && (
        <section className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2">
          {circuit && (
            <Link href={`/circuits/${circuit.slug}`} className={`group relative flex min-h-56 flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white ${circuit.tone}`}>
              {circuit.coverUrl && <img src={circuit.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-black/5" />
              <div className="relative">
                <p className="text-xs font-bold tracking-[0.14em] uppercase opacity-80">Do this trip yourself</p>
                <p className="text-2xl font-extrabold">{circuit.title}</p>
                <p className="mt-1 text-sm text-white/85">{circuit.days} days · {circuit.stopCount} stops · earn the <Trophy className="inline h-3.5 w-3.5" /> {circuit.badgeName} badge</p>
              </div>
            </Link>
          )}
          {van && (
            <div className="space-y-2">
              <p className="eyebrow">Travelled in</p>
              <VanCard van={van} />
            </div>
          )}
        </section>
      )}

      {more.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="section-title">More stories{circuit ? ` from ${circuit.title}` : ""}</h2>
            <Link href={user ? "/stories/new" : "/login"} className="btn-outline"><PenLine className="h-4 w-4" /> Write yours</Link>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{more.map((x) => <StoryCard key={x.id} s={x} />)}</div>
        </section>
      )}
    </article>
  );
}
