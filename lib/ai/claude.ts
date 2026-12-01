// Claude watches the van tour (as still frames) and reads the transcript and caption,
// then returns every listing field plus evidence for the host to check.
import "server-only";
import fs from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";
import { FACILITIES, VAN_TYPES } from "../facilities";
import { SECTIONS, type SectionKey } from "../sections";
import type { Confidence, DraftCheck } from "../ai-listing";
import type { VanType } from "../types";
import { fmtTime, type Frame } from "./media";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

/** Real AI only when a key is configured and AI_MOCK isn't forcing demo mode. */
export const claudeEnabled = () =>
  Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) && process.env.AI_MOCK !== "1";

const nullable = (type: string, extra: Record<string, unknown> = {}) => ({ anyOf: [{ type, ...extra }, { type: "null" }] });

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "title", "description", "highlights", "type", "make", "model", "year", "fuel", "transmission", "seats", "sleeps",
    "length_m", "mileage_kmpl", "facilities", "rules", "city", "state", "cover_frame", "photos", "checks", "questions",
  ],
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    highlights: { type: "array", items: { type: "string" } },
    type: nullable("string", { enum: VAN_TYPES.map((t) => t.key) }),
    make: nullable("string"),
    model: nullable("string"),
    year: nullable("integer"),
    fuel: nullable("string", { enum: ["diesel", "petrol", "cng", "electric"] }),
    transmission: nullable("string", { enum: ["manual", "automatic"] }),
    seats: nullable("integer"),
    sleeps: nullable("integer"),
    length_m: nullable("number"),
    mileage_kmpl: nullable("number"),
    facilities: { type: "array", items: { type: "string", enum: FACILITIES.map((f) => f.key) } },
    rules: nullable("string"),
    city: nullable("string"),
    state: nullable("string"),
    cover_frame: nullable("integer"),
    photos: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["frame", "section", "caption"],
        properties: {
          frame: { type: "integer" },
          section: { type: "string", enum: SECTIONS.map((x) => x.key) },
          caption: { type: "string" },
        },
      },
    },
    checks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["field", "confidence", "evidence"],
        properties: {
          field: { type: "string" },
          confidence: { type: "string", enum: ["high", "medium", "low"] },
          evidence: { type: "string" },
        },
      },
    },
    questions: { type: "array", items: { type: "string" } },
  },
} as const;

export interface ClaudeListing {
  title: string;
  description: string;
  highlights: string[];
  type: VanType | null;
  make: string | null;
  model: string | null;
  year: number | null;
  fuel: string | null;
  transmission: string | null;
  seats: number | null;
  sleeps: number | null;
  length_m: number | null;
  mileage_kmpl: number | null;
  facilities: string[];
  rules: string | null;
  city: string | null;
  state: string | null;
  cover_frame: number | null;
  photos: { frame: number; section: SectionKey; caption: string }[];
  checks: { field: string; confidence: Confidence; evidence: string }[];
  questions: string[];
}

const SYSTEM = `You are the listing assistant for Camper India, a marketplace where hosts rent out campervans, motorhomes, caravans and 4x4 campers to travellers in India.

A host has shared a tour video of their vehicle. You get still frames sampled evenly through the video (each labelled with its number and timestamp), plus whatever text exists: the video title, the host's caption or description, and a transcript of the voice-over. Turn this into a complete, accurate rental listing.

Accuracy rules. Renters will rely on this, and the host reviews it before publishing.
- Fill a field only from what you can see in the frames or what the text says. Use null when the video doesn't show or say it. Never guess the year, mileage, length or price.
- Make and model: name them when a badge, logo or the speaker identifies them, or when the body shape is unmistakable (for example a Force Traveller or Tempo Traveller-style van). Otherwise null.
- Sleeps: count actual sleeping spots you can see or that are stated (fixed beds, a dinette that converts, a roof tent, bunks). Seats: forward-facing seats with belts used while driving.
- Facilities: include a key only when the frames show it or the text clearly mentions it. A visible window AC unit or roof AC counts as "ac". A gas cylinder with a burner counts as "stove". Running water needs a tap and sink.
- City and state: only if the text or a visible registration/location makes it clear.
- For every field you fill, add a check saying where it came from ("Frame 7 (0:42): two-burner stove next to the sink", "Voice-over: 'sleeps four'", "Caption: 2023 model") and how sure you are. For facilities use the field name "facility:<key>". Mark anything inferred rather than seen or stated as medium or low.
- Questions: list the things a renter would want that the video can't answer (for example fuel type, mileage, pet policy, pick-up city), phrased as short questions to the host. Pricing is handled elsewhere; don't ask about it.

Writing rules.
- Title: up to 70 characters, evocative but factual, for example "Himalayan Wanderer: 4-berth Force Traveller with shower".
- Description: 120 to 180 words in warm, confident English for Indian travellers. Open with the experience (where this van takes you), then the layout, sleeping, kitchen, bathroom and power, then who it suits (couples, families, friends, workations). Only mention features you are including in the facilities or checks. No emojis, no hashtags, no exclamation marks, no prices.
- Highlights: 3 to 5 short phrases (under 8 words each) a renter would scan, such as "Hot-water shower and cassette toilet".
- Rules: house rules only if the host states them, else null.
Photos, section by section. Renters browse the listing's photos by part of the van, so tag the best frames by section.
- Sections: ${SECTIONS.map((x) => `${x.key} (${x.label})`).join(", ")}.
- For every section the video shows, pick the 1 to 3 best frames of it (sharp, well lit, each showing something different). Skip sections the video doesn't show. Skip blurry frames, close-ups of faces, and title or text cards.
- A frame belongs to the one section it mainly shows. Put each frame in at most one section.
- Caption each photo in 3 to 8 words with what a renter sees, for example "Double bed with storage underneath" or "Two-burner stove beside the sink". Only describe what's visible.
- Order photos the way a tour would go: exterior, cabin, living, sleeping, kitchen, bathroom, storage, power, outdoor.
- Cover frame: the single most inviting frame for the listing's main photo, usually a clear exterior or the van at a scenic spot. It must be one of your photos. Null if no frame is good enough.`;

export async function askClaude(input: {
  frames: Frame[];
  title: string;
  caption: string;
  transcript: string;
  transcriptSource: "captions" | "speech" | "none";
}): Promise<{ listing: ClaudeListing; model: string }> {
  const client = new Anthropic();
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const f of input.frames) {
    content.push({ type: "text", text: `Frame ${f.index} (${fmtTime(f.seconds)})` });
    content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: (await fs.readFile(f.file)).toString("base64") } });
  }
  const text = [
    `Video title: ${input.title || "(none)"}`,
    `Host's caption / description:\n${input.caption || "(none)"}`,
    `Voice-over transcript (${input.transcriptSource === "captions" ? "from the video's captions" : input.transcriptSource === "speech" ? "speech-to-text" : "not available"}):\n${input.transcript ? input.transcript.slice(0, 30_000) : "(none)"}`,
    `Facility keys you may use: ${FACILITIES.map((f) => `${f.key} (${f.label})`).join(", ")}.`,
    "Now write the listing.",
  ].join("\n\n");
  content.push({ type: "text", text });

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    // If the main model declines, the API retries on a fallback model in the same call.
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA as unknown as Record<string, unknown> } },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === "refusal") throw new Error("Claude declined to analyse this video.");
  if (msg.stop_reason === "max_tokens") throw new Error("Claude's answer was cut off. Try a shorter video.");
  const out = msg.content.find((b) => b.type === "text");
  if (!out || out.type !== "text") throw new Error("Claude returned no listing.");
  return { listing: JSON.parse(out.text) as ClaudeListing, model: msg.model };
}

export function toChecks(l: ClaudeListing): DraftCheck[] {
  return l.checks.map((c) => ({ field: c.field, confidence: c.confidence, evidence: c.evidence }));
}
