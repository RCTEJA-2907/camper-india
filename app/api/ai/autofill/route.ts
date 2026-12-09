import { analyzeVideo, type VideoSource } from "@/lib/ai/analyze";
import { canHost, currentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 300;

// Builds a listing draft from a van tour. Streams newline-delimited JSON so the form can
// show progress: {"type":"step",...} lines, then {"type":"draft","draft":{...}} or {"type":"error",...}.
export async function POST(req: Request) {
  const user = await currentUser();
  if (!(await canHost(user))) return Response.json({ error: "Hosts only" }, { status: 401 });
  const body = (await req.json()) as { url?: string; upload?: string; caption?: string };
  const source: VideoSource | null = body.upload
    ? { kind: "upload", name: body.upload }
    : body.url?.trim()
      ? { kind: "link", url: body.url.trim() }
      : null;
  if (!source) return Response.json({ error: "Upload a video or paste a YouTube / Instagram link" }, { status: 400 });
  if (source.kind === "link" && !/^https?:\/\//i.test(source.url)) return Response.json({ error: "That doesn't look like a link" }, { status: 400 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const draft = await analyzeVideo(source, body.caption ?? "", (step, message) => send({ type: "step", step, message }));
        send({ type: "draft", draft });
      } catch (e) {
        console.error("[ai autofill]", e);
        send({ type: "error", error: (e as Error).message });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
