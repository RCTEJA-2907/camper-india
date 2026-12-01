// Build a listing draft from a YouTube / Instagram video.
//
// Phase 1 (now): keyword extraction over the video's title (via YouTube oEmbed) plus
// any caption/description text the host pastes. No API keys needed.
//
// Phase 2 (planned): fetch the transcript + sample frames and ask an LLM (e.g. Claude,
// with vision) to fill the same ListingDraft shape. Only `analyzeListingVideo` needs to
// change; the host form and API route already consume ListingDraft.
import { FACILITIES, VAN_TYPES } from "./facilities";
import type { VanType } from "./types";

export interface ListingDraft {
  platform: "youtube" | "instagram" | "other";
  embedUrl: string | null;
  title?: string;
  description?: string;
  type?: VanType;
  make?: string;
  model?: string;
  year?: number;
  sleeps?: number;
  seats?: number;
  fuel?: string;
  transmission?: string;
  facilities: string[];
  notes: string[];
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

async function youtubeTitle(url: string): Promise<{ title?: string; author?: string }> {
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

export async function analyzeListingVideo(url: string, caption = ""): Promise<ListingDraft> {
  const { platform, embedUrl } = detectPlatform(url);
  const notes: string[] = [];
  let videoTitle = "";

  if (platform === "youtube") {
    const meta = await youtubeTitle(url);
    if (meta.title) {
      videoTitle = meta.title;
      notes.push(`Read the YouTube title: “${meta.title}”.`);
    } else notes.push("Couldn't read the YouTube title. Paste the description below for better results.");
  } else if (platform === "instagram") {
    notes.push("Instagram doesn't expose captions without an API token, so paste the caption below.");
  } else {
    notes.push("Not a YouTube or Instagram link. Paste a description to auto-fill.");
  }

  const text = ` ${videoTitle} ${caption} `.toLowerCase();
  const draft: ListingDraft = { platform, embedUrl, facilities: [], notes };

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

  if (videoTitle) draft.title = videoTitle.slice(0, 80);
  if (caption.trim()) draft.description = caption.trim().slice(0, 1000);

  const found = draft.facilities.length + ["sleeps", "make", "type", "year"].filter((k) => k in draft).length;
  notes.push(
    found
      ? `Found ${found} detail(s). Check them before publishing.`
      : "Couldn't find details in the text. Fill the form by hand.",
  );
  return draft;
}
