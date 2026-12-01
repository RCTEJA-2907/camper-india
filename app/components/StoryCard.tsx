import Link from "next/link";
import { Clapperboard, Heart, Route } from "lucide-react";
import type { StoryCard as StoryCardT } from "@/lib/community";
import { youtubeId, youtubeThumb, readingMinutes } from "@/lib/youtube";
import { Avatar } from "./Avatar";

export function storyCover(s: Pick<StoryCardT, "coverUrl" | "videoIds" | "body" | "circuitCover">) {
  const firstVideo = s.videoIds[0] ?? s.body.match(/^https?:\/\/\S*youtu\S+$/m)?.[0];
  const vid = firstVideo ? youtubeId(firstVideo) : null;
  return { src: s.coverUrl ?? (vid ? youtubeThumb(vid) : s.circuitCover), hasVideo: !!vid };
}

export function StoryCard({ s, wide = false }: { s: StoryCardT; wide?: boolean }) {
  const { src, hasVideo } = storyCover(s);
  return (
    <Link href={`/stories/${s.id}`} className={`group flex gap-4 ${wide ? "flex-col sm:flex-row" : "flex-col"}`}>
      <div className={`relative shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-300 to-rose-400 ${wide ? "aspect-[4/3] sm:w-72" : "aspect-[16/10]"}`}>
        {src && <img src={src} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
        {hasVideo && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
            <Clapperboard className="h-3.5 w-3.5" /> Video
          </span>
        )}
      </div>
      <div className="min-w-0 space-y-2">
        {s.circuitTitle && (
          <p className="inline-flex items-center gap-1 text-xs font-bold tracking-wide text-brand-600 uppercase">
            <Route className="h-3.5 w-3.5" /> {s.circuitTitle}
          </p>
        )}
        <h3 className="text-lg leading-snug font-bold group-hover:text-brand-600">{s.title}</h3>
        <p className="line-clamp-3 text-sm text-stone-600">{s.excerpt}</p>
        <div className="flex items-center gap-2 pt-1 text-xs text-stone-500">
          <Avatar name={s.authorName} size="sm" />
          <span className="font-semibold text-stone-800">{s.authorName}</span>
          <span>· {readingMinutes(s.body)} min read</span>
          {s.cheers > 0 && <span className="inline-flex items-center gap-0.5">· <Heart className="h-3 w-3 fill-rose-500 text-rose-500" /> {s.cheers}</span>}
        </div>
      </div>
    </Link>
  );
}
