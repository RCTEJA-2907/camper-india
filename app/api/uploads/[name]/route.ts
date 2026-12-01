import { serve } from "@/lib/storage";

export const runtime = "nodejs";

// Serves host uploads from data/uploads or the S3/R2 bucket, with Range support so videos can seek.
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  return serve((await params).name, req);
}
