// The AI listing builder: video in, ListingDraft out.
//
//   1. Get the video: a host upload, or a YouTube / Instagram link downloaded with yt-dlp
//      (which also gives us the title, caption and any subtitles).
//   2. Cut it into still frames with ffmpeg.
//   3. Get the voice-over: the video's captions, or speech-to-text if a key is set.
//   4. Ask Claude to watch the frames, read the text and fill every listing field.
//      Without ANTHROPIC_API_KEY it runs in demo mode: a keyword pass over the text.
//
// `onStep` reports progress so the host sees what's happening during the ~30-60 s run.
import "server-only";
import fsp from "node:fs/promises";
import { UPLOAD_DIR, localCopy, publishLocal, storageKind, uploadUrl } from "../storage";
import { FACILITY_BY_KEY, VAN_TYPES } from "../facilities";
import { detectPlatform, keywordDraft, youtubeTitle, type DraftCheck, type DraftFrame, type ListingDraft } from "../ai-listing";
import { downloadVideo, extractAudio, extractFrames, hasAudio, makeWorkDir, videoDuration, type Frame } from "./media";
import { transcribe, transcriptionEnabled } from "./transcribe";
import { isSection } from "../sections";
import { askClaude, claudeEnabled, MODEL, toChecks, type ClaudeListing } from "./claude";

export type Step = "video" | "frames" | "transcript" | "ai" | "done";
export type OnStep = (step: Step, message: string) => void;

export type VideoSource = { kind: "upload"; name: string } | { kind: "link"; url: string };

const SAFE_UPLOAD = /^[\w-]+\.(mp4|mov|m4v|webm)$/i;

export async function analyzeVideo(source: VideoSource, caption: string, onStep: OnStep): Promise<ListingDraft> {
  const notes: string[] = [];
  const work = await makeWorkDir();
  const scratch: string[] = []; // local copies to drop afterwards when files live in the bucket
  try {
    // 1. The video
    let file: string | null = null;
    let title = "";
    let platformText = "";
    let captions = "";
    let platform: ListingDraft["platform"] = "upload";
    let embedUrl: string | null = null;
    let videoUpload: string | undefined;

    if (source.kind === "upload") {
      file = SAFE_UPLOAD.test(source.name) ? await localCopy(source.name) : null;
      if (!file) throw new Error("Upload not found. Choose the video again.");
      scratch.push(file);
      videoUpload = source.name;
      onStep("video", "Got your video");
    } else {
      ({ platform, embedUrl } = detectPlatform(source.url));
      onStep("video", platform === "instagram" ? "Downloading the Instagram reel…" : platform === "youtube" ? "Downloading the YouTube video…" : "Downloading the video…");
      try {
        const d = await downloadVideo(source.url, work);
        file = d.file;
        title = d.title;
        platformText = d.description;
        captions = d.subtitles;
        onStep("video", title ? `Downloaded “${title.slice(0, 60)}”` : "Downloaded the video");
      } catch (e) {
        notes.push(`Couldn't download the video (${(e as Error).message}). Upload the video file instead for the full analysis.`);
        if (platform === "youtube") title = (await youtubeTitle(source.url)).title ?? "";
        onStep("video", "Couldn't download the video, using the text only");
      }
    }

    // 2. Frames
    let frames: Frame[] = [];
    if (file) {
      onStep("frames", "Cutting the video into frames…");
      const duration = await videoDuration(file);
      // Enough frames that every part of the van shows up at least once.
      const count = Math.max(12, Math.min(24, Math.round(duration / 3)));
      frames = await extractFrames(file, duration, count, UPLOAD_DIR);
      await Promise.all(frames.map((f) => publishLocal(f.name)));
      scratch.push(...frames.map((f) => f.file));
      onStep("frames", `Took ${frames.length} frames from ${Math.round(duration)} s of video`);
    }

    // 3. Voice-over
    let transcript = captions;
    let transcriptSource: ListingDraft["sources"]["transcript"] = captions ? "captions" : "none";
    if (!transcript && file && transcriptionEnabled() && (await hasAudio(file))) {
      onStep("transcript", "Listening to the voice-over…");
      try {
        transcript = await transcribe(await extractAudio(file, work));
        if (transcript) transcriptSource = "speech";
      } catch (e) {
        notes.push(`Skipped the voice-over: ${(e as Error).message}.`);
      }
    }
    onStep(
      "transcript",
      transcriptSource === "captions" ? "Read the video's captions" : transcriptSource === "speech" ? "Transcribed the voice-over" : "No voice-over transcript, using frames and caption",
    );

    const fullCaption = [caption.trim(), platformText.trim()].filter(Boolean).join("\n\n");
    if (!frames.length && !fullCaption && !title && !transcript) {
      throw new Error("Couldn't get the video or any text from that link. Upload the video file, or paste the caption.");
    }

    const base = {
      platform, embedUrl, videoUpload, notes,
      frames: frames.map<DraftFrame>((f) => ({ name: f.name, url: uploadUrl(f.name), seconds: f.seconds })),
      sources: { frames: frames.length, transcript: transcriptSource, caption: Boolean(fullCaption) },
    };

    // 4. Claude (or demo mode)
    if (claudeEnabled()) {
      onStep("ai", "Claude is watching the tour and writing your listing…");
      try {
        const { listing, model } = await askClaude({ frames, title, caption: fullCaption, transcript, transcriptSource });
        onStep("done", "Draft ready");
        if (model !== MODEL) notes.push(`Written by ${model} (fallback model).`);
        return fromClaude(listing, frames, base);
      } catch (e) {
        notes.push(`Claude couldn't finish (${(e as Error).message}). This is a basic draft from the text; check every field.`);
      }
    } else {
      onStep("ai", "Demo mode: drafting from the text (add ANTHROPIC_API_KEY for real AI)…");
      notes.push("Demo mode: no ANTHROPIC_API_KEY is set, so this draft comes from keywords in the title, caption and transcript, not from watching the video.");
    }
    const draft = demoDraft(`${title}\n${fullCaption}\n${transcript}`, title, fullCaption, base);
    onStep("done", "Draft ready");
    return draft;
  } finally {
    await fsp.rm(work, { recursive: true, force: true });
    if (storageKind === "s3") await Promise.all(scratch.map((f) => fsp.rm(f, { force: true })));
  }
}

type Base = Pick<ListingDraft, "platform" | "embedUrl" | "videoUpload" | "notes" | "frames" | "sources">;

function fromClaude(l: ClaudeListing, frames: Frame[], base: Base): ListingDraft {
  // Tag frames with their section and caption; the cover goes first, the rest in tour order.
  const byIndex = new Map(frames.map((f, i) => [f.index, i]));
  const draftFrames = base.frames.map((f) => ({ ...f }));
  const picked: string[] = [];
  for (const p of l.photos) {
    const i = byIndex.get(p.frame);
    if (i === undefined || !isSection(p.section) || picked.includes(draftFrames[i].name)) continue;
    draftFrames[i].section = p.section;
    draftFrames[i].label = p.caption.trim().slice(0, 80);
    picked.push(draftFrames[i].name);
  }
  const cover = l.cover_frame !== null ? byIndex.get(l.cover_frame) : undefined;
  const coverName = cover !== undefined ? draftFrames[cover].name : null;
  const photoFrames = coverName && picked.includes(coverName) ? [coverName, ...picked.filter((n) => n !== coverName)] : picked;
  const pos = (n: number | null, max: number) => (n && n > 0 && n <= max ? n : undefined);
  const highlights = l.highlights.filter(Boolean).slice(0, 5);
  return {
    ...base,
    engine: "claude",
    frames: draftFrames,
    title: l.title.slice(0, 90),
    description: highlights.length ? `${l.description.trim()}\n\n${highlights.map((h) => `• ${h}`).join("\n")}` : l.description.trim(),
    highlights,
    type: l.type ?? undefined,
    make: l.make ?? undefined,
    model: l.model ?? undefined,
    year: l.year && l.year >= 1980 && l.year <= new Date().getFullYear() + 1 ? l.year : undefined,
    fuel: l.fuel ?? undefined,
    transmission: l.transmission ?? undefined,
    seats: pos(l.seats, 20),
    sleeps: pos(l.sleeps, 12),
    length_m: l.length_m && l.length_m > 2 && l.length_m < 15 ? l.length_m : undefined,
    mileage_kmpl: l.mileage_kmpl && l.mileage_kmpl > 2 && l.mileage_kmpl < 40 ? l.mileage_kmpl : undefined,
    rules: l.rules ?? undefined,
    city: l.city ?? undefined,
    state: l.state ?? undefined,
    facilities: l.facilities.filter((k) => FACILITY_BY_KEY[k]),
    photoFrames,
    checks: toChecks(l),
    questions: l.questions.slice(0, 6),
  };
}

function demoDraft(text: string, title: string, caption: string, base: Base): ListingDraft {
  const k = keywordDraft(text);
  const typeLabel = VAN_TYPES.find((t) => t.key === k.type)?.label.toLowerCase() ?? "campervan";
  const vehicle = [k.make, k.model].filter(Boolean).join(" ") || typeLabel;
  const facilityLabels = k.facilities.map((f) => FACILITY_BY_KEY[f].label.toLowerCase());
  const sleepLine = k.sleeps ? `It sleeps ${k.sleeps}` : "It is set up for overnight stays";
  const description = [
    `Take the road less travelled in this ${vehicle}. ${sleepLine}, so you can wake up to mountain air, a quiet beach or a forest clearing without hunting for a hotel.`,
    facilityLabels.length ? `On board you'll find ${listJoin(facilityLabels)}.` : "",
    "It suits couples and small groups who want to set their own pace.",
  ].filter(Boolean).join(" ");

  const checks: DraftCheck[] = [];
  const src = caption ? "Caption" : title ? "Video title" : "Transcript";
  for (const f of ["make", "type", "year", "sleeps", "seats", "fuel", "transmission"] as const) {
    if (k[f] !== undefined) checks.push({ field: f, confidence: "medium", evidence: `${src} mentions it (keyword match)` });
  }
  for (const f of k.facilities) checks.push({ field: `facility:${f}`, confidence: "medium", evidence: `${src} mentions it (keyword match)` });

  const step = Math.max(1, Math.floor(base.frames.length / 5));
  return {
    ...base,
    ...k,
    engine: "demo",
    title: title ? title.slice(0, 80) : k.make ? `${vehicle} ${k.sleeps ? `· sleeps ${k.sleeps}` : "campervan"}` : undefined,
    description,
    highlights: [],
    photoFrames: base.frames.filter((_, i) => i % step === 0).slice(0, 5).map((f) => f.name),
    checks,
    questions: ["Which city do renters pick the van up from?", "Is it diesel or petrol, and what mileage does it give?", "Are pets allowed?"],
  };
}

function listJoin(xs: string[]) {
  return xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
