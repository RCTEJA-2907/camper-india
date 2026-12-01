"use client";

import { useState } from "react";
import { Clapperboard, ImagePlus, Send } from "lucide-react";
import { saveStory } from "@/app/community-actions";
import { youtubeId, youtubeThumb } from "@/lib/youtube";

export interface StoryFormValues {
  storyId?: number;
  title: string;
  body: string;
  videos: string;
  circuitId: number | null;
  vanId: number | null;
  tripDays: number | null;
  tripMonth: string | null;
  coverUrl: string | null;
}

const ERRORS: Record<string, string> = {
  short: "Give your story a title and at least a couple of sentences.",
  video: "One of the video links isn't a YouTube link we can embed. Use youtube.com/watch?v=… or youtu.be/… links.",
  circuit: "That circuit doesn't exist any more.",
  van: "That van doesn't exist any more.",
};

export function StoryForm({
  initial, circuits, vans, error,
}: {
  initial: StoryFormValues;
  circuits: { id: number; title: string }[];
  vans: { id: number; title: string; mine: boolean }[];
  error?: string;
}) {
  const [videos, setVideos] = useState(initial.videos);
  const [cover, setCover] = useState<string | null>(initial.coverUrl);
  const links = videos.split(/[\n,]+/).map((l) => l.trim()).filter(Boolean);
  const myVans = vans.filter((v) => v.mine);
  const otherVans = vans.filter((v) => !v.mine);

  return (
    <form action={saveStory} className="grid gap-8 lg:grid-cols-[1fr_340px]">
      {initial.storyId && <input type="hidden" name="storyId" value={initial.storyId} />}
      <div className="space-y-5">
        {error && ERRORS[error] && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-rose-200">{ERRORS[error]}</p>}
        <label className="block">
          <span className="label">Title</span>
          <input name="title" required minLength={4} maxLength={120} defaultValue={initial.title} placeholder="Five days in Spiti with a diesel heater" className="input !py-3 font-display !text-xl font-bold" />
        </label>
        <label className="block">
          <span className="label">Your story</span>
          <textarea
            name="body" required minLength={40} rows={18} defaultValue={initial.body} className="input leading-relaxed"
            placeholder={"Where did you go, what surprised you, what would you tell someone doing it next?\n\n## Use two hashes for a heading\n\nPaste a YouTube link on its own line to embed it right there:\nhttps://www.youtube.com/watch?v=..."}
          />
          <span className="mt-1.5 block text-xs text-stone-500">
            Leave a blank line between paragraphs. Start a line with <code className="rounded bg-stone-100 px-1">##</code> for a heading. A YouTube link on its own line becomes a video.
          </span>
        </label>
      </div>

      <aside className="space-y-5">
        <div className="card space-y-4 !p-5">
          <p className="font-bold">Cover photo</p>
          <label className="group relative flex aspect-[16/10] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 text-sm text-stone-500 hover:border-brand-400">
            {cover ? <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <span className="flex flex-col items-center gap-1"><ImagePlus className="h-6 w-6" /> Add a photo</span>}
            <input
              type="file" name="cover" accept="image/*" className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) setCover(URL.createObjectURL(f)); }}
            />
          </label>
          <p className="text-xs text-stone-500">No photo? We'll use your first video's thumbnail.</p>
        </div>

        <div className="card space-y-3 !p-5">
          <p className="flex items-center gap-2 font-bold"><Clapperboard className="h-4 w-4 text-rose-600" /> YouTube videos</p>
          <textarea
            name="videos" rows={3} value={videos} onChange={(e) => setVideos(e.target.value)} className="input text-xs"
            placeholder={"https://youtu.be/…\nOne link per line"}
          />
          {links.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {links.map((l, i) => {
                const id = youtubeId(l);
                return id ? (
                  <img key={i} src={youtubeThumb(id)} alt="" className="aspect-video w-full rounded-lg object-cover" />
                ) : (
                  <span key={i} className="grid aspect-video place-items-center rounded-lg bg-rose-50 p-2 text-center text-[11px] font-semibold text-rose-700">Not a YouTube link</span>
                );
              })}
            </div>
          )}
          <p className="text-xs text-stone-500">These show at the top of your story. Your own vlog or one that helped you plan.</p>
        </div>

        <div className="card space-y-4 !p-5">
          <p className="font-bold">About the trip</p>
          <label className="block">
            <span className="label">Circuit</span>
            <select name="circuitId" defaultValue={initial.circuitId ?? ""} className="input cursor-pointer">
              <option value="">Not on a circuit</option>
              {circuits.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">Van</span>
            <select name="vanId" defaultValue={initial.vanId ?? ""} className="input cursor-pointer">
              <option value="">My own vehicle / not listed</option>
              {myVans.length > 0 && <optgroup label="Vans you've travelled in">{myVans.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</optgroup>}
              <optgroup label="All vans">{otherVans.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</optgroup>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Days</span>
              <input type="number" name="tripDays" min={1} max={365} defaultValue={initial.tripDays ?? ""} className="input" />
            </label>
            <label className="block">
              <span className="label">When</span>
              <input type="month" name="tripMonth" defaultValue={initial.tripMonth ?? ""} className="input" />
            </label>
          </div>
        </div>
        <button className="btn w-full !py-3"><Send className="h-4 w-4" /> {initial.storyId ? "Save changes" : "Publish story"}</button>
      </aside>
    </form>
  );
}
