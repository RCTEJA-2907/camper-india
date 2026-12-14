import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "@/lib/auth/config";

// Short links for outreach and Instagram bios: camperindia.com/b/<slug> → the builder's page.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.replace(/[^\w-]/g, "");
  return NextResponse.redirect(new URL(`/builders/${slug}`, authConfig.appUrl), 308);
}
