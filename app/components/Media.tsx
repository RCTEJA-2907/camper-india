import type { Media } from "@/lib/types";

export function MediaItem({ m, className = "" }: { m: Media; className?: string }) {
  if (m.kind === "image") return <img src={m.url} alt={m.caption || ""} className={`object-cover ${className}`} />;
  if (m.kind === "video") return <video src={m.url} controls className={`bg-black object-contain ${className}`} />;
  return <iframe src={m.url} className={`bg-black ${className}`} allow="encrypted-media; picture-in-picture" allowFullScreen />;
}
