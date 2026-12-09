import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "@/lib/auth/config";
import { currentUser } from "@/lib/auth";
import { NEXT_COOKIE, nextCookieOpts, safeNext } from "@/lib/auth/session";

// /api/auth/next?to=/builders/join → remember the page, then log in. After login (Google, WhatsApp
// or sign-up) people land back on it instead of their home page.
export async function GET(req: NextRequest) {
  const to = safeNext(req.nextUrl.searchParams.get("to"));
  if (to && (await currentUser())) return NextResponse.redirect(new URL(to, authConfig.appUrl));
  if (to) (await cookies()).set(NEXT_COOKIE, to, nextCookieOpts());
  return NextResponse.redirect(new URL("/login", authConfig.appUrl));
}
