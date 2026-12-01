import { youtubeEmbed } from "@/lib/youtube";

export function YouTube({ id, title = "YouTube video" }: { id: string; title?: string }) {
  return (
    <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_20px_40px_-24px_rgba(0,0,0,0.6)]">
      <iframe
        src={youtubeEmbed(id)}
        title={title}
        className="h-full w-full"
        loading="lazy"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
