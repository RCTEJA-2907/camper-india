import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { authConfig } from "@/lib/auth/config";
import { exchangeGoogleCode, GOOGLE_FLOW_COOKIE, type GoogleFlow } from "@/lib/auth/google";
import { unsign } from "@/lib/auth/signed";
import { signInWithGoogle } from "@/lib/auth/signin";

export async function GET(req: NextRequest) {
  const jar = await cookies();
  const flow = unsign<GoogleFlow>(jar.get(GOOGLE_FLOW_COOKIE)?.value);
  jar.delete(GOOGLE_FLOW_COOKIE);
  const back = (path: string) => NextResponse.redirect(new URL(path, authConfig.appUrl));

  const code = req.nextUrl.searchParams.get("code");
  if (req.nextUrl.searchParams.get("error")) return back("/login"); // they pressed Cancel
  if (!flow || !code || req.nextUrl.searchParams.get("state") !== flow.state) return back("/login?error=google");

  try {
    const profile = await exchangeGoogleCode(code, flow);
    return back(await signInWithGoogle(profile));
  } catch (e) {
    console.error("[auth] Google sign-in failed:", e);
    return back("/login?error=google");
  }
}
