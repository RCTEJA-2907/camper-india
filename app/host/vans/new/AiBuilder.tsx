"use client";

import { useRef, useState } from "react";
import { Check, CircleAlert, Film, Link2, Loader2, MessageCircleQuestion, Plus, Sparkles, Upload, X } from "lucide-react";
import type { ListingDraft } from "@/lib/ai-listing";
import { FACILITY_BY_KEY } from "@/lib/facilities";
import { SECTIONS } from "@/lib/sections";
import { toast } from "@/app/components/Toaster";

type StepKey = "upload" | "video" | "frames" | "transcript" | "ai";
type StepState = { state: "todo" | "busy" | "done"; message: string };

const STEPS: { key: StepKey; label: string }[] = [
  { key: "upload", label: "Upload" },
  { key: "video", label: "Get the video" },
  { key: "frames", label: "Pick frames" },
  { key: "transcript", label: "Voice-over" },
  { key: "ai", label: "Write the listing" },
];

const FIELD_LABELS: Record<string, string> = {
  title: "Title", description: "Description", type: "Type", make: "Make", model: "Model", year: "Year", fuel: "Fuel",
  transmission: "Transmission", seats: "Seats", sleeps: "Sleeps", length_m: "Length", mileage_kmpl: "Mileage",
  rules: "House rules", city: "City", state: "State", highlights: "Highlights",
};

export function fieldLabel(field: string) {
  if (field.startsWith("facility:")) return FACILITY_BY_KEY[field.slice(9)]?.label ?? field.slice(9);
  return FIELD_LABELS[field] ?? field;
}

export function AiBuilder({ mode, onDraft }: { mode: "claude" | "demo"; onDraft: (d: ListingDraft) => void }) {
  const [tab, setTab] = useState<"upload" | "link">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [steps, setSteps] = useState<Partial<Record<StepKey, StepState>>>({});
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  // Kept photos in order (first = cover), and each one's section and caption.
  const [photos, setPhotos] = useState<string[]>([]);
  const [tags, setTags] = useState<Record<string, { section: string; caption: string }>>({});
  const [collapsed, setCollapsed] = useState(false);
  const uploaded = useRef<{ file: File; name: string } | null>(null);

  const ready = tab === "upload" ? Boolean(file) : /^https?:\/\//.test(url.trim());
  const mark = (key: StepKey, state: StepState["state"], message: string) =>
    setSteps((s) => {
      const next = { ...s, [key]: { state, message } };
      // Finishing a step finishes every earlier one.
      const idx = STEPS.findIndex((x) => x.key === key);
      for (const x of STEPS.slice(0, idx)) if (next[x.key]?.state === "busy") next[x.key] = { ...next[x.key]!, state: "done" };
      return next;
    });

  function uploadVideo(f: File): Promise<string> {
    if (uploaded.current?.file === f) return Promise.resolve(uploaded.current.name);
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/ai/video");
      xhr.setRequestHeader("x-filename", encodeURIComponent(f.name));
      xhr.setRequestHeader("Content-Type", "application/octet-stream");
      xhr.upload.onprogress = (e) => e.lengthComputable && mark("upload", "busy", `Uploading… ${Math.round((e.loaded / e.total) * 100)}%`);
      xhr.onload = () => {
        try {
          const d = JSON.parse(xhr.responseText);
          if (xhr.status >= 300) return reject(new Error(d.error ?? "Upload failed"));
          uploaded.current = { file: f, name: d.name };
          resolve(d.name);
        } catch {
          reject(new Error("Upload failed"));
        }
      };
      xhr.onerror = () => reject(new Error("Upload failed. Check your connection."));
      xhr.send(f);
    });
  }

  async function run() {
    setBusy(true);
    setError("");
    setSteps({});
    setDraft(null);
    setCollapsed(false);
    try {
      let upload: string | undefined;
      if (tab === "upload" && file) {
        mark("upload", "busy", "Uploading…");
        upload = await uploadVideo(file);
        mark("upload", "done", `Uploaded ${file.name}`);
      }
      const res = await fetch("/api/ai/autofill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tab === "upload" ? { upload, caption } : { url: url.trim(), caption }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Something went wrong");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      let got: ListingDraft | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines.filter(Boolean)) {
          const ev = JSON.parse(line);
          if (ev.type === "step") {
            if (ev.step === "done") mark("ai", "done", ev.message);
            else mark(ev.step, "busy", ev.message);
          } else if (ev.type === "draft") got = ev.draft;
          else if (ev.type === "error") throw new Error(ev.error);
        }
      }
      if (!got) throw new Error("The analysis stopped early. Try again.");
      setSteps((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, { ...v!, state: "done" }])));
      setDraft(got);
      setPhotos(got.photoFrames);
      setTags(Object.fromEntries(got.frames.map((f) => [f.name, { section: f.section ?? "", caption: f.label ?? "" }])));
      onDraft(got);
      toast({ text: "Your listing is filled in", detail: "Check the fields marked AI below, fix anything that's wrong, then publish." });
    } catch (e) {
      setError((e as Error).message);
      toast({ kind: "error", text: "The AI couldn't build your listing", detail: (e as Error).message });
      setSteps((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v!.state === "busy" ? { ...v!, state: "todo" } : v!])));
    } finally {
      setBusy(false);
    }
  }

  const togglePhoto = (name: string) => setPhotos((p) => (p.includes(name) ? p.filter((x) => x !== name) : [...p, name]));
  const makeCover = (name: string) => setPhotos((p) => [name, ...p.filter((x) => x !== name)]);
  const tag = (name: string, patch: Partial<{ section: string; caption: string }>) =>
    setTags((t) => ({ ...t, [name]: { ...(t[name] ?? { section: "", caption: "" }), ...patch } }));
  const frameByName = new Map(draft?.frames.map((f) => [f.name, f]));
  const groups = [...SECTIONS.map((x) => ({ key: x.key as string, label: x.label as string })), { key: "", label: "No section yet" }]
    .map((g) => ({ ...g, names: photos.filter((n) => (tags[n]?.section ?? "") === g.key) }))
    .filter((g) => g.names.length);
  const spare = draft?.frames.filter((f) => !photos.includes(f.name)) ?? [];
  const visibleSteps = STEPS.filter((s) => steps[s.key] || (busy && s.key !== "upload"));
  const lowChecks = draft?.checks.filter((c) => c.confidence !== "high") ?? [];

  return (
    <section className="bg-night relative space-y-4 overflow-hidden rounded-3xl p-6 text-white sm:p-8">
      <Sparkles className="pointer-events-none absolute -top-4 -right-4 h-32 w-32 text-white/5" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="section-title flex items-center gap-2"><Sparkles className="h-5 w-5 text-brand-300" /> Build your listing from a video</h2>
          <p className="mt-1 text-sm text-white/70">
            Share your van tour. AI watches it, fills in the specs, sleeping spots and facilities, writes the description and picks photos of each part of the van. You check everything before publishing.
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${mode === "claude" ? "bg-brand-500/20 text-brand-200 ring-1 ring-brand-300/40" : "bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/40"}`}>
          {mode === "claude" ? "Powered by Claude" : "Demo mode"}
        </span>
      </div>

      <div className="inline-flex rounded-full bg-white/10 p-1 text-sm font-semibold">
        {([["upload", "Upload a video", Upload], ["link", "YouTube or Instagram link", Link2]] as const).map(([k, label, Icon]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition ${tab === k ? "bg-white text-ink-900" : "text-white/80 hover:text-white"}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "upload" ? (
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-white/25 px-4 py-6 text-center transition hover:border-brand-300 hover:bg-white/5">
          <Film className="h-8 w-8 text-brand-300" />
          <span className="text-sm font-semibold">{file ? file.name : "Choose your walkaround video"}</span>
          <span className="text-xs text-white/60">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · it will also be added to your listing` : "MP4 or MOV, up to 500 MB. Talk through the features as you film for the best results."}</span>
          <input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      ) : (
        <input
          name="source_video_url" value={url} onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=…  or  https://www.instagram.com/reel/…" className="input"
        />
      )}
      <textarea
        value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} className="input"
        placeholder="Optional: anything the video doesn't show, e.g. “2023 Force Traveller, diesel, 12 km/l, pick-up in Manali, pets welcome”"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={run} disabled={!ready || busy} className="btn">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {busy ? "Working on it…" : draft ? "Run again" : "Watch & write my listing"}
        </button>
        {busy && <span className="text-xs text-white/60">Usually 30 to 90 seconds.</span>}
        {error && <span className="inline-flex items-center gap-1 text-sm font-medium text-rose-300"><CircleAlert className="h-4 w-4" />{error}</span>}
      </div>

      {visibleSteps.length > 0 && (
        <ol className="grid gap-2 sm:grid-cols-2">
          {visibleSteps.map((s) => {
            const st = steps[s.key];
            return (
              <li key={s.key} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm">
                {st?.state === "done" ? <Check className="h-4 w-4 shrink-0 text-forest-500" /> : st?.state === "busy" ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-300" /> : <span className="h-4 w-4 shrink-0 rounded-full border border-white/30" />}
                <span className={st ? "text-white" : "text-white/50"}>{st?.message ?? s.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      {draft && collapsed && (
        <button type="button" onClick={() => setCollapsed(false)} className="text-sm font-semibold text-brand-200 hover:text-white">Show the AI review panel</button>
      )}
      {draft && !collapsed && (
        <div className="space-y-5 rounded-2xl bg-white p-5 text-sm text-stone-900">
          <div>
            <p className="font-display text-lg font-extrabold">
              {draft.engine === "claude" ? "Your draft is ready. Check it below." : "Demo draft ready. Check it below."}
            </p>
            <p className="mt-1 text-stone-600">
              Filled fields are marked <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-100 px-1.5 text-xs font-bold text-brand-700"><Sparkles className="h-3 w-3" />AI</span>. Edit anything that's wrong. Fields marked
              {" "}<span className="rounded-full bg-amber-100 px-1.5 text-xs font-bold text-amber-800">Check</span> were inferred, not clearly seen or said.
            </p>
            {draft.notes.length > 0 && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-stone-500">{draft.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
          </div>

          {draft.frames.length > 0 && (
            <div className="space-y-4">
              <div>
                <p className="label">Photos by section</p>
                <p className="text-xs text-stone-500">
                  Renters can browse your van section by section. Change a photo's section or caption if it's off. The cover is the main photo unless you upload your own below.
                </p>
              </div>
              {groups.length === 0 && <p className="text-stone-500">No photos kept yet. Tap a frame below to add it.</p>}
              {groups.map((g) => (
                <div key={g.key || "none"}>
                  <p className="mb-1.5 text-xs font-bold tracking-wide text-stone-500 uppercase">{g.label} <span className="font-medium normal-case">· {g.names.length}</span></p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {g.names.map((n) => {
                      const f = frameByName.get(n)!;
                      const t = tags[n] ?? { section: "", caption: "" };
                      return (
                        <div key={n} className="space-y-1">
                          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-stone-100 ring-2 ring-brand-500">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={f.url} alt={t.caption || "Frame"} className="h-full w-full object-cover" />
                            {photos[0] === n ? (
                              <span className="absolute top-1 left-1 rounded-full bg-ink-900/80 px-2 py-0.5 text-[10px] font-bold text-white">Cover</span>
                            ) : (
                              <button type="button" onClick={() => makeCover(n)} className="absolute top-1 left-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-stone-800 hover:bg-white">Make cover</button>
                            )}
                            <button type="button" onClick={() => togglePhoto(n)} aria-label="Remove photo" className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-white/85 text-stone-800 hover:bg-white"><X className="h-3.5 w-3.5" /></button>
                          </div>
                          <select value={t.section} onChange={(e) => tag(n, { section: e.target.value })} aria-label="Section" className="w-full rounded-lg bg-stone-50 px-2 py-1 text-xs font-semibold ring-1 ring-stone-200">
                            <option value="">No section</option>
                            {SECTIONS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                          </select>
                          <input value={t.caption} onChange={(e) => tag(n, { caption: e.target.value })} maxLength={80} placeholder="Caption" aria-label="Caption" className="w-full rounded-lg px-2 py-1 text-xs ring-1 ring-stone-200" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {spare.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-bold tracking-wide text-stone-500 uppercase">More frames from your video <span className="font-medium normal-case">· tap to add</span></p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {spare.map((f) => (
                      <button key={f.name} type="button" onClick={() => togglePhoto(f.name)} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-stone-100 opacity-70 ring-1 ring-stone-200 transition hover:opacity-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={f.url} alt={`Frame at ${f.seconds}s`} className="h-full w-full object-cover" />
                        <span className="absolute right-0.5 bottom-0.5 grid h-4 w-4 place-items-center rounded-full bg-white/90 text-stone-800"><Plus className="h-3 w-3" /></span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {draft.questions.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200">
              <p className="flex items-center gap-1.5 font-semibold"><MessageCircleQuestion className="h-4 w-4 text-amber-600" /> The video didn't answer these. Add them below if you can.</p>
              <ul className="mt-1 list-disc pl-5 text-stone-700">{draft.questions.map((q) => <li key={q}>{q}</li>)}</ul>
            </div>
          )}

          {draft.checks.length > 0 && (
            <details className="group rounded-xl ring-1 ring-stone-200" open={lowChecks.length > 0 && lowChecks.length <= 6}>
              <summary className="cursor-pointer px-3 py-2 font-semibold">
                Where each detail came from ({draft.checks.length}{lowChecks.length ? `, ${lowChecks.length} to double-check` : ""})
              </summary>
              <ul className="divide-y divide-stone-100 px-3 pb-2">
                {[...draft.checks].sort((a, b) => rank(a.confidence) - rank(b.confidence)).map((c) => (
                  <li key={c.field + c.evidence} className="flex items-start gap-2 py-1.5">
                    <span className={`mt-0.5 shrink-0 rounded-full px-1.5 text-[11px] font-bold ${c.confidence === "high" ? "bg-emerald-100 text-emerald-800" : c.confidence === "medium" ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"}`}>{c.confidence}</span>
                    <span><span className="font-semibold">{fieldLabel(c.field)}</span> <span className="text-stone-500">· {c.evidence}</span></span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <button type="button" onClick={() => setCollapsed(true)} className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-900">
            <X className="h-3.5 w-3.5" /> Hide the AI panel (your filled fields stay)
          </button>
        </div>
      )}

      {/* What the publish action receives from the builder */}
      {draft && <input type="hidden" name="ai_draft" value={JSON.stringify({ ...draft, frames: undefined })} />}
      {photos.map((p) => <input key={p} type="hidden" name="ai_photos" value={JSON.stringify({ name: p, section: tags[p]?.section || null, caption: tags[p]?.caption ?? "" })} />)}
      {draft?.videoUpload && <input type="hidden" name="ai_video" value={draft.videoUpload} />}
    </section>
  );
}

const rank = (c: string) => (c === "low" ? 0 : c === "medium" ? 1 : 2);
