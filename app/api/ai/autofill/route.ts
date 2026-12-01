import { analyzeListingVideo } from "@/lib/ai-listing";
import { currentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await currentUser();
  if (user?.role !== "host") return Response.json({ error: "Hosts only" }, { status: 401 });
  const { url, caption } = (await req.json()) as { url?: string; caption?: string };
  if (!url) return Response.json({ error: "Add a YouTube or Instagram link" }, { status: 400 });
  return Response.json(await analyzeListingVideo(url, caption ?? ""));
}
