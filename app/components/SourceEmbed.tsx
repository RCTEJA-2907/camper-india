import { AtSign, ExternalLink, PlayCircle } from "lucide-react";
import { youtubeEmbed } from "@/lib/youtube";

export type SourceEmbedT = { id: number; kind: string; ref: string; title: string; author: string };

/** Where the original lives, for the credit link. */
export const sourceUrl = (e: Pick<SourceEmbedT, "kind" | "ref">) =>
  e.kind === "youtube" ? `https://www.youtube.com/watch?v=${e.ref}` : `https://www.instagram.com/p/${e.ref}/`;

/**
 * A van or build the business posted on its own YouTube or Instagram, through the platform's official
 * embed (the media stays on their account), with a credit and a link to the original.
 */
export function SourceEmbed({ e }: { e: SourceEmbedT }) {
  const yt = e.kind === "youtube";
  return (
    <figure className="overflow-hidden rounded-2xl bg-white ring-1 ring-stone-900/[0.06]">
      {yt ? (
        <div className="aspect-video bg-black">
          <iframe src={youtubeEmbed(e.ref)} title={e.title || "YouTube video"} className="h-full w-full" loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        </div>
      ) : (
        <div className="h-[540px] bg-stone-50">
          <iframe src={`https://www.instagram.com/p/${e.ref}/embed/`} title={e.title || "Instagram post"} className="h-full w-full" loading="lazy" scrolling="no" />
        </div>
      )}
      <figcaption className="space-y-1 px-4 py-3">
        {e.title && <p className="font-semibold text-stone-900">{e.title}</p>}
        <a href={sourceUrl(e)} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-brand-600">
          {yt ? <PlayCircle className="h-3.5 w-3.5" /> : <AtSign className="h-3.5 w-3.5" />}
          From {e.author || (yt ? "their channel" : "their Instagram")} on {yt ? "YouTube" : "Instagram"} <ExternalLink className="h-3 w-3" />
        </a>
      </figcaption>
    </figure>
  );
}
