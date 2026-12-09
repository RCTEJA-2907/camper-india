import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { UPLOAD_DIR, publishLocal, uploadUrl } from "@/lib/storage";
import { canHost, currentUser } from "@/lib/auth";

export const runtime = "nodejs";

const VIDEO_EXT = new Set([".mp4", ".mov", ".m4v", ".webm"]);
const MAX_BYTES = 500 * 1024 * 1024;

// Upload a van tour video for the AI listing builder. The body is the raw file, streamed to
// disk (phone videos are big). Returns the stored name, which /api/ai/autofill then analyses.
export async function POST(req: Request) {
  const user = await currentUser();
  if (!(await canHost(user))) return Response.json({ error: "Hosts only" }, { status: 401 });
  const ext = path.extname(decodeURIComponent(req.headers.get("x-filename") ?? "")).toLowerCase();
  if (!VIDEO_EXT.has(ext)) return Response.json({ error: "Upload an MP4, MOV or WebM video" }, { status: 400 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return Response.json({ error: "Videos up to 500 MB, please" }, { status: 413 });
  if (!req.body) return Response.json({ error: "Empty upload" }, { status: 400 });

  const name = `tour-${crypto.randomUUID()}${ext}`;
  const dest = path.join(UPLOAD_DIR, name);
  let bytes = 0;
  try {
    await pipeline(
      Readable.fromWeb(req.body as import("node:stream/web").ReadableStream),
      async function* (src) {
        for await (const chunk of src) {
          bytes += chunk.length;
          if (bytes > MAX_BYTES) throw new Error("too big");
          yield chunk;
        }
      },
      fs.createWriteStream(dest),
    );
  } catch {
    fs.rmSync(dest, { force: true });
    return Response.json({ error: bytes > MAX_BYTES ? "Videos up to 500 MB, please" : "Upload failed" }, { status: 400 });
  }
  try {
    await publishLocal(name); // to the bucket in production; the local copy stays for the analysis
  } catch (e) {
    console.error("upload to storage failed", e);
    return Response.json({ error: "Couldn't store the video. Try again." }, { status: 502 });
  }
  return Response.json({ name, url: uploadUrl(name) });
}
