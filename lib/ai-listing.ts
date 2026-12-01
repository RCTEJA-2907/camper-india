// The contract between the AI listing builder and the host form.
//
// lib/ai/analyze.ts watches the van video (frames + transcript + caption) with Claude and
// returns a ListingDraft. The host reviews every field in app/host/vans/new/VanForm.tsx
// before publishing. The keyword extractor below powers demo mode (no API key) and fills
// gaps if Claude is unavailable.
import { FACILITIES, VAN_TYPES } from "./facilities";
import type { VanType } from "./types";
import type { SectionKey } from "./sections";

export type Confidence = "high" | "medium" | "low";

export interface DraftFrame {
  name: string; // file name in data/uploads
  url: string; // /api/uploads/<name>
  seconds: number;
  label?: string; // caption, e.g. "Two-burner stove beside the sink"
  section?: SectionKey; // part of the van it shows, set on frames picked as photos
}

export interface DraftCheck {
  field: string; // a form field, e.g. "sleeps", or "facility:shower"
  confidence: Confidence;
  evidence: string; // where it came from, e.g. "Frame 7: bed folded out" or "Voice-over at 1:12"
}

export interface ListingDraft {
  engine: "claude" | "demo";
  platform: "youtube" | "instagram" | "upload" | "other";
  embedUrl: string | null;
  /** Uploaded tour video saved in data/uploads, added to the listing on publish. */
  videoUpload?: string;
  title?: string;
  description?: string;
  highlights?: string[];
  type?: VanType;
  make?: string;
  model?: string;
  year?: number;
  sleeps?: number;
  seats?: number;
  fuel?: string;
  transmission?: string;
  length_m?: number;
  mileage_kmpl?: number;
  rules?: string;
  city?: string;
  state?: string;
  facilities: string[];
  frames: DraftFrame[];
  /** Frames Claude picked as listing photos (tagged by section in `frames`), cover first. */
  photoFrames: string[];
  checks: DraftCheck[];
  /** Things the video can't answer, for the host to fill in. */
  questions: string[];
  notes: string[];
  sources: { frames: number; transcript: "captions" | "speech" | "none"; caption: boolean };
}

export function detectPlatform(url: string): { platform: ListingDraft["platform"]; embedUrl: string | null } {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return { platform: "youtube", embedUrl: `https://www.youtube.com/embed/${u.pathname.slice(1)}` };
    if (host.endsWith("youtube.com")) {
      const id = u.searchParams.get("v") ?? u.pathname.match(/\/(shorts|embed|live)\/([\w-]+)/)?.[2];
      return { platform: "youtube", embedUrl: id ? `https://www.youtube.com/embed/${id}` : null };
    }
    if (host.endsWith("instagram.com")) {
      const m = u.pathname.match(/\/(p|reel|reels|tv)\/([\w-]+)/);
      return { platform: "instagram", embedUrl: m ? `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed` : null };
    }
  } catch {
    /* fall through */
  }
  return { platform: "other", embedUrl: null };
}

const MAKES = [
  "Force Traveller", "Force Urbania", "Force Gurkha", "Tata Winger", "Tata Ace", "Mahindra Thar",
  "Mahindra Bolero", "Mahindra Scorpio", "Toyota Hilux", "Isuzu D-Max", "Isuzu V-Cross",
  "Maruti Eeco", "Volkswagen", "Mercedes Sprinter", "Ford Transit", "Eicher", "Ashok Leyland",
];

export async function youtubeTitle(url: string): Promise<{ title?: string; author?: string }> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return {};
    const j = (await res.json()) as { title?: string; author_name?: string };
    return { title: j.title, author: j.author_name };
  } catch {
    return {};
  }
}

/** Keyword pass over any text (title, caption, transcript). Used in demo mode and as a fallback. */
export function keywordDraft(rawText: string): Partial<ListingDraft> & { facilities: string[] } {
  const text = ` ${rawText} `.toLowerCase();
  const draft: Partial<ListingDraft> & { facilities: string[] } = { facilities: [] };

  const has = (phrase: string) =>
    new RegExp(`(^|[^a-z0-9])${phrase.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}([^a-z0-9]|$)`).test(text);
  draft.facilities = FACILITIES.filter((f) => f.keywords.some(has)).map((f) => f.key);

  const sleeps = text.match(/sleeps?\s*(\d{1,2})|(\d{1,2})\s*(?:-|\s)?(?:berth|sleeper|people sleep|persons? sleep)/);
  if (sleeps) draft.sleeps = Number(sleeps[1] ?? sleeps[2]);
  const seats = text.match(/(\d{1,2})\s*(?:-|\s)?seat(?:er|s)?/);
  if (seats) draft.seats = Number(seats[1]);
  const year = text.match(/\b(20[0-2]\d)\b/);
  if (year) draft.year = Number(year[1]);

  for (const t of VAN_TYPES) if (has(t.key)) draft.type = t.key;
  if (!draft.type && /caravan|trailer/.test(text)) draft.type = "caravan";
  if (!draft.type && /motor ?home|rv\b/.test(text)) draft.type = "motorhome";

  const make =
    MAKES.find((m) => has(m.toLowerCase())) ?? MAKES.find((m) => m.includes(" ") && has(m.split(" ").slice(-1)[0].toLowerCase()));
  if (make) {
    const [mk, ...rest] = make.split(" ");
    draft.make = mk;
    draft.model = rest.join(" ");
  }
  if (/\bpetrol\b/.test(text)) draft.fuel = "petrol";
  else if (/\bdiesel\b/.test(text)) draft.fuel = "diesel";
  else if (/\b(ev|electric)\b/.test(text)) draft.fuel = "electric";
  if (has("automatic")) draft.transmission = "automatic";
  else if (has("manual")) draft.transmission = "manual";
  return draft;
}
