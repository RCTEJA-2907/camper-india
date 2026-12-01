import Link from "next/link";
import { PenLine, X } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { listCircuits, listStories } from "@/lib/community";
import { StoryCard } from "../components/StoryCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Travel stories · Camper India" };

export default async function StoriesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const circuits = await listCircuits();
  const active = circuits.find((c) => c.slug === sp.circuit);
  const all = await listStories({ circuitId: active?.id });
  const videos = sp.videos === "1";
  const shown = videos ? all.filter((s) => s.videoIds.length || /youtu\.?be/.test(s.body)) : all;
  const [lead, ...rest] = shown;
  const href = (q: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ circuit: sp.circuit, videos: sp.videos, ...q }).filter(([, v]) => v) as [string, string][]);
    return p.size ? `/stories?${p}` : "/stories";
  };

  return (
    <div className="space-y-10">
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="eyebrow">Stories from the road</p>
          <h1 className="mt-2 text-4xl leading-tight font-extrabold sm:text-5xl">Real campervan trips across India</h1>
          <p className="mt-3 text-stone-600 sm:text-lg">
            Routes, mistakes, roadside chai and the views that made it worth it. Written by travellers and hosts, often with video.
          </p>
        </div>
        <Link href={user ? "/stories/new" : "/login"} className="btn"><PenLine className="h-4 w-4" /> Write a story</Link>
      </section>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none]">
        <Link href={href({ circuit: undefined })} className={`chip shrink-0 ${!active ? "!bg-ink-900 !text-white !ring-ink-900" : ""}`}>All circuits</Link>
        {circuits.map((c) => (
          <Link key={c.slug} href={href({ circuit: c.slug })} className={`chip shrink-0 ${active?.slug === c.slug ? "!bg-ink-900 !text-white !ring-ink-900" : ""}`}>
            {c.title}
          </Link>
        ))}
        <Link href={href({ videos: videos ? undefined : "1" })} className={`chip shrink-0 ${videos ? "!bg-rose-600 !text-white !ring-rose-600" : ""}`}>
          With video {videos && <X className="h-3.5 w-3.5" />}
        </Link>
      </div>

      {!lead ? (
        <div className="card flex flex-col items-center gap-3 py-14 text-center">
          <PenLine className="h-10 w-10 text-brand-500" />
          <p className="font-display text-xl font-bold">No stories here yet</p>
          <p className="text-stone-500">Been on this road? Your story could be the first.</p>
          <Link href={user ? `/stories/new${active ? `?circuit=${active.id}` : ""}` : "/login"} className="btn mt-2">Write a story</Link>
        </div>
      ) : (
        <>
          <StoryCard s={lead} wide />
          {rest.length > 0 && (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((s) => <StoryCard key={s.id} s={s} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
