// Where host uploads (photos, tour videos, AI-builder frames) live.
//
// - Local (default, development): files sit in data/uploads on this machine.
// - S3-compatible (production): set S3_BUCKET and friends to keep them in Cloudflare R2,
//   AWS S3, Backblaze B2, Supabase Storage... A server's own disk is wiped on every deploy,
//   so production must use this.
//
// Either way a file is addressed by its bare name and served at /api/uploads/<name>, so the
// URLs saved in the database don't change if you move from one to the other.
import "server-only";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/** Local folder for uploads in development, and scratch space for video analysis in production. */
export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const env = (k: string) => process.env[k]?.trim() || undefined;
const BUCKET = env("S3_BUCKET");
/** Public base URL of the bucket (an R2 custom domain or r2.dev URL). If set, files are served from there directly. */
const PUBLIC_URL = env("S3_PUBLIC_URL")?.replace(/\/+$/, "");

export const storageKind = BUCKET ? "s3" : "local";

let client: S3Client | null = null;
function s3(): S3Client {
  client ??= new S3Client({
    region: env("S3_REGION") ?? "auto", // R2 uses "auto"
    endpoint: env("S3_ENDPOINT"), // e.g. https://<account-id>.r2.cloudflarestorage.com ; empty for AWS
    forcePathStyle: Boolean(env("S3_ENDPOINT")),
    credentials: env("S3_ACCESS_KEY_ID")
      ? { accessKeyId: env("S3_ACCESS_KEY_ID")!, secretAccessKey: env("S3_SECRET_ACCESS_KEY") ?? "" }
      : undefined,
  });
  return client;
}

export const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".gif": "image/gif", ".avif": "image/avif", ".mp4": "video/mp4", ".webm": "video/webm",
  ".mov": "video/quicktime", ".m4v": "video/mp4",
};
export const contentType = (name: string) => CONTENT_TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream";

const safe = (name: string) => path.basename(name);
export const uploadUrl = (name: string) => `/api/uploads/${safe(name)}`;

/** Store bytes under `name`. */
export async function saveBuffer(name: string, body: Buffer): Promise<void> {
  name = safe(name);
  if (!BUCKET) return fsp.writeFile(path.join(UPLOAD_DIR, name), body);
  await s3().send(new PutObjectCommand({ Bucket: BUCKET, Key: name, Body: body, ContentType: contentType(name), CacheControl: "public, max-age=31536000, immutable" }));
}

/** Store a file that already sits in UPLOAD_DIR (a streamed video upload, an extracted frame). No-op locally. */
export async function publishLocal(name: string): Promise<void> {
  if (!BUCKET) return;
  name = safe(name);
  const file = path.join(UPLOAD_DIR, name);
  const { size } = await fsp.stat(file);
  await s3().send(new PutObjectCommand({
    Bucket: BUCKET, Key: name, Body: fs.createReadStream(file), ContentLength: size,
    ContentType: contentType(name), CacheControl: "public, max-age=31536000, immutable",
  }));
}

export async function exists(name: string): Promise<boolean> {
  name = safe(name);
  if (!BUCKET) return fs.existsSync(path.join(UPLOAD_DIR, name));
  try {
    await s3().send(new HeadObjectCommand({ Bucket: BUCKET, Key: name }));
    return true;
  } catch {
    return false;
  }
}

/** Path to a local copy of `name` (downloaded from the bucket if this server doesn't have it), or null. */
export async function localCopy(name: string): Promise<string | null> {
  name = safe(name);
  const file = path.join(UPLOAD_DIR, name);
  if (fs.existsSync(file)) return file;
  if (!BUCKET) return null;
  try {
    const obj = await s3().send(new GetObjectCommand({ Bucket: BUCKET, Key: name }));
    await pipeline(obj.Body as Readable, fs.createWriteStream(file));
    return file;
  } catch {
    await fsp.rm(file, { force: true });
    return null;
  }
}

/** Serve `name` as an HTTP response, honouring Range so videos can seek. */
export async function serve(name: string, req: Request): Promise<Response> {
  name = safe(name);
  const headers: Record<string, string> = { "Content-Type": contentType(name), "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable" };
  const range = req.headers.get("range") ?? undefined;

  if (BUCKET) {
    if (PUBLIC_URL) return Response.redirect(`${PUBLIC_URL}/${encodeURIComponent(name)}`, 302);
    try {
      const obj = await s3().send(new GetObjectCommand({ Bucket: BUCKET, Key: name, Range: range }));
      if (obj.ContentLength != null) headers["Content-Length"] = String(obj.ContentLength);
      if (obj.ContentRange) headers["Content-Range"] = obj.ContentRange;
      return new Response(Readable.toWeb(obj.Body as Readable) as ReadableStream, { status: obj.ContentRange ? 206 : 200, headers });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  }

  const file = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(file)) return new Response("Not found", { status: 404 });
  const size = fs.statSync(file).size;
  const m = range?.match(/bytes=(\d*)-(\d*)/);
  if (m) {
    const start = m[1] ? Number(m[1]) : 0;
    const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, { headers: { ...headers, "Content-Length": String(size) } });
}

/** For the health check: can we reach the bucket? */
export async function storageOk(): Promise<boolean> {
  if (!BUCKET) return true;
  try {
    await s3().send(new HeadObjectCommand({ Bucket: BUCKET, Key: "__health" }));
    return true;
  } catch (e) {
    // 404 means we reached the bucket and our keys work.
    return (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404;
  }
}
