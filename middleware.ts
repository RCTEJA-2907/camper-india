import { NextResponse, type NextRequest } from "next/server";

// /login?next=/host/vans/new → remember the page in a cookie, so every sign-in route
// (Google, WhatsApp, sign-up) can send people back there. See lib/auth/next.ts.
export function middleware(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next");
  const res = NextResponse.next();
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")) {
    res.cookies.set("camper_next", next.slice(0, 200), {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 60, secure: req.nextUrl.protocol === "https:",
    });
  }
  return res;
}

export const config = { matcher: "/login" };
