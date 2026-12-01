import { NextResponse } from "next/server";
import { authConfig, googleMode, isProd } from "@/lib/auth/config";
import { GOOGLE_FLOW_COOKIE, googleAuthUrl, newGoogleFlow } from "@/lib/auth/google";
import { sign } from "@/lib/auth/signed";

// "Continue with Google" → Google's consent screen (or the dev mock).
export async function GET() {
  const mode = googleMode();
  if (mode === "mock") return NextResponse.redirect(new URL("/login/google-mock", authConfig.appUrl));
  if (mode === "off") return NextResponse.redirect(new URL("/login?error=google_off", authConfig.appUrl));

  const flow = newGoogleFlow();
  const res = NextResponse.redirect(googleAuthUrl(flow));
  res.cookies.set(GOOGLE_FLOW_COOKIE, sign(flow, 600), { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
