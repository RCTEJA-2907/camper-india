// Optional speech-to-text for the van tour's voice-over.
//
// Claude reads images and text but not audio, so the spoken tour ("this is our 2-burner
// stove, the bed folds out for two…") needs a transcript. YouTube links usually come with
// captions (see media.ts). For uploads and Instagram reels we can transcribe the audio
// with any OpenAI-compatible speech-to-text API (OpenAI Whisper, Groq, …) when a key is set.
// Without a key we skip this step and Claude works from the frames and the caption.
import "server-only";
import fs from "node:fs/promises";

export const transcriptionEnabled = () => Boolean(process.env.TRANSCRIBE_API_KEY || process.env.OPENAI_API_KEY);

export async function transcribe(audioFile: string): Promise<string> {
  const key = process.env.TRANSCRIBE_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return "";
  const base = (process.env.TRANSCRIBE_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const form = new FormData();
  form.append("file", new Blob([await fs.readFile(audioFile)], { type: "audio/mpeg" }), "audio.mp3");
  form.append("model", process.env.TRANSCRIBE_MODEL || "whisper-1");
  form.append("response_format", "text");
  const res = await fetch(`${base}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
    signal: AbortSignal.timeout(3 * 60_000),
  });
  if (!res.ok) throw new Error(`Transcription failed (HTTP ${res.status})`);
  return (await res.text()).trim();
}
