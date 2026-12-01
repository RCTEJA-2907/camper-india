// Video plumbing for the AI listing builder: download a YouTube / Instagram video,
// read its title, caption and subtitles, and cut it into still frames for Claude.
//
// Tools:
// - ffmpeg comes from the `ffmpeg-static` npm package (no install needed). FFMPEG_PATH overrides it.
// - yt-dlp downloads links. We use YTDLP_PATH, else `yt-dlp` on PATH, else we fetch the
//   standalone yt-dlp binary from its GitHub releases into data/bin on first use.
import "server-only";
import { execFile } from "node:child_process";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { promisify } from "node:util";
import ffmpegStatic from "ffmpeg-static";

const run = promisify(execFile);
const BIN_DIR = path.join(process.cwd(), "data", "bin");

/** Longest video we analyse. Van tours are short; longer videos are trimmed to this. */
export const MAX_SECONDS = 10 * 60;

export function ffmpegPath(): string {
  return process.env.FFMPEG_PATH || (ffmpegStatic as unknown as string | null) || "ffmpeg";
}

async function onPath(cmd: string): Promise<string | null> {
  try {
    const { stdout } = await run(process.platform === "win32" ? "where" : "which", [cmd]);
    return stdout.split("\n")[0].trim() || null;
  } catch {
    return null;
  }
}

let ytdlpPromise: Promise<string> | null = null;

/** Path to a working yt-dlp, downloading the standalone build if needed. */
export function ytdlpPath(): Promise<string> {
  ytdlpPromise ??= (async () => {
    if (process.env.YTDLP_PATH) return process.env.YTDLP_PATH;
    const sys = await onPath("yt-dlp");
    if (sys) return sys;
    const asset =
      process.platform === "darwin" ? "yt-dlp_macos" : process.platform === "win32" ? "yt-dlp.exe" : process.arch === "arm64" ? "yt-dlp_linux_aarch64" : "yt-dlp_linux";
    const dest = path.join(BIN_DIR, asset);
    if (!fs.existsSync(dest)) {
      await fsp.mkdir(BIN_DIR, { recursive: true });
      const res = await fetch(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`, { signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error(`Couldn't download yt-dlp (HTTP ${res.status})`);
      const tmp = dest + ".part";
      await fsp.writeFile(tmp, Buffer.from(await res.arrayBuffer()));
      await fsp.chmod(tmp, 0o755);
      await fsp.rename(tmp, dest);
    }
    return dest;
  })().catch((e) => {
    ytdlpPromise = null; // try again next time
    throw e;
  });
  return ytdlpPromise;
}

export async function makeWorkDir(): Promise<string> {
  return fsp.mkdtemp(path.join(os.tmpdir(), "camper-ai-"));
}

export interface Downloaded {
  file: string;
  title: string;
  description: string;
  uploader: string;
  subtitles: string;
}

/**
 * Download a public video with yt-dlp. Instagram sometimes needs a logged-in browser:
 * set YTDLP_COOKIES_FROM_BROWSER=chrome (or safari/firefox) to reuse its cookies.
 */
export async function downloadVideo(url: string, dir: string): Promise<Downloaded> {
  const bin = await ytdlpPath();
  const args = [
    "--no-playlist", "--no-progress", "--no-warnings", "--restrict-filenames",
    "-f", "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b[height<=720]/b",
    "--merge-output-format", "mp4",
    "--ffmpeg-location", ffmpegPath(),
    "--max-filesize", "500M",
    "--write-info-json",
    "--write-subs", "--write-auto-subs", "--sub-langs", "en.*,hi.*,en,hi", "--sub-format", "vtt", "--convert-subs", "vtt",
    "--ignore-errors", // a missing subtitle track must not fail the download
    "-o", path.join(dir, "video.%(ext)s"),
  ];
  if (process.env.YTDLP_COOKIES_FROM_BROWSER) args.push("--cookies-from-browser", process.env.YTDLP_COOKIES_FROM_BROWSER);
  if (process.env.YTDLP_COOKIES_FILE) args.push("--cookies", process.env.YTDLP_COOKIES_FILE);
  args.push(url);

  try {
    await run(bin, args, { timeout: 5 * 60_000, maxBuffer: 20 * 1024 * 1024 });
  } catch (e) {
    const err = e as { stderr?: string; message: string };
    const files = await fsp.readdir(dir);
    if (!files.some((f) => /^video\.(mp4|webm|mkv|mov)$/.test(f))) {
      const line = (err.stderr || err.message).split("\n").find((l) => l.includes("ERROR")) ?? err.message;
      throw new Error(line.replace(/^ERROR:\s*/, "").slice(0, 300));
    }
  }

  const files = await fsp.readdir(dir);
  const video = files.find((f) => /^video\.(mp4|webm|mkv|mov)$/.test(f));
  if (!video) throw new Error("The video downloaded without a playable file.");
  let info: { title?: string; description?: string; uploader?: string; channel?: string } = {};
  const infoFile = files.find((f) => f.endsWith(".info.json"));
  if (infoFile) {
    try { info = JSON.parse(await fsp.readFile(path.join(dir, infoFile), "utf8")); } catch { /* ignore */ }
  }
  const subFile = files.filter((f) => f.endsWith(".vtt")).sort((a, b) => Number(b.includes(".en")) - Number(a.includes(".en")))[0];
  const subtitles = subFile ? vttToText(await fsp.readFile(path.join(dir, subFile), "utf8")) : "";
  return {
    file: path.join(dir, video),
    title: info.title ?? "",
    description: info.description ?? "",
    uploader: info.uploader ?? info.channel ?? "",
    subtitles,
  };
}

/** WebVTT to plain text, dropping timings, tags and the repeated lines of auto-captions. */
export function vttToText(vtt: string): string {
  const out: string[] = [];
  for (const raw of vtt.split(/\r?\n/)) {
    const line = raw.replace(/<[^>]+>/g, "").trim();
    if (!line || line === "WEBVTT" || /^(Kind|Language|NOTE|STYLE)\b/.test(line) || line.includes("-->") || /^\d+$/.test(line)) continue;
    if (out[out.length - 1] !== line) out.push(line);
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}

/** Duration in seconds, read from ffmpeg's banner (ffmpeg-static ships without ffprobe). */
export async function videoDuration(file: string): Promise<number> {
  const res = await run(ffmpegPath(), ["-hide_banner", "-i", file], { maxBuffer: 5 * 1024 * 1024 }).catch((e) => e as { stderr: string });
  const m = String(res.stderr ?? "").match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!m) throw new Error("Couldn't read the video. Is it a normal MP4 or MOV file?");
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

export function hasAudio(file: string): Promise<boolean> {
  return run(ffmpegPath(), ["-hide_banner", "-i", file], { maxBuffer: 5 * 1024 * 1024 })
    .catch((e) => e as { stderr: string })
    .then((r) => /Stream #.*Audio:/.test(String(r.stderr ?? "")));
}

export interface Frame {
  index: number; // 1-based, as Claude sees it
  seconds: number;
  file: string; // absolute path
  name: string; // file name inside outDir
}

/**
 * Cut `count` evenly spaced frames (long edge 1024px, JPEG) into outDir.
 * Frames skip the first and last 3% of the video, where intros and end cards live.
 */
export async function extractFrames(file: string, duration: number, count: number, outDir: string): Promise<Frame[]> {
  const span = Math.min(duration, MAX_SECONDS);
  const start = span * 0.03;
  const step = (span * 0.94) / count;
  const id = crypto.randomUUID().slice(0, 8);
  const jobs = Array.from({ length: count }, (_, i) => {
    const seconds = Math.round((start + step * (i + 0.5)) * 10) / 10;
    const name = `frame-${id}-${String(i + 1).padStart(2, "0")}.jpg`;
    return { index: i + 1, seconds, name, file: path.join(outDir, name) };
  });
  const frames: Frame[] = [];
  for (let i = 0; i < jobs.length; i += 4) {
    await Promise.all(
      jobs.slice(i, i + 4).map(async (j) => {
        try {
          await run(ffmpegPath(), [
            "-hide_banner", "-loglevel", "error", "-ss", String(j.seconds), "-i", file, "-frames:v", "1",
            "-vf", "scale='if(gt(iw,ih),min(1024,iw),-2)':'if(gt(iw,ih),-2,min(1024,ih))'", "-q:v", "3", "-y", j.file,
          ], { timeout: 60_000 });
          if (fs.existsSync(j.file)) frames.push(j);
        } catch {
          /* a frame that fails to decode is skipped */
        }
      }),
    );
  }
  return frames.sort((a, b) => a.index - b.index);
}

/** Mono 16 kHz MP3 of the soundtrack, small enough for speech-to-text APIs (≤ 25 MB for 10 min). */
export async function extractAudio(file: string, dir: string): Promise<string> {
  const out = path.join(dir, "audio.mp3");
  await run(ffmpegPath(), ["-hide_banner", "-loglevel", "error", "-i", file, "-t", String(MAX_SECONDS), "-vn", "-ac", "1", "-ar", "16000", "-b:a", "32k", "-y", out], { timeout: 3 * 60_000 });
  return out;
}

export function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}
