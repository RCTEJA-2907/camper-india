import "server-only";
import { cookies } from "next/headers";
import type { User } from "../types";

// Where to send someone after they log in or finish signing up, e.g. back to /host/vans/new
// when an outreach link brought them there logged out. middleware.ts stores /login?next=… in
// this cookie, so it survives the Google round-trip, the WhatsApp code and the sign-up steps.
export const NEXT_COOKIE = "camper_next";

/** Only same-site paths: "/host/vans/new" yes, "//evil.com" or "https://…" no. */
export function safeNext(v: string | null | undefined): string | null {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || v.startsWith("/login") || v.startsWith("/signup")) return null;
  return v.slice(0, 200);
}

export const loginUrl = (next: string) => `/login?next=${encodeURIComponent(next)}`;

export async function peekNext(): Promise<string | null> {
  return safeNext((await cookies()).get(NEXT_COOKIE)?.value);
}

export const homeFor = (u: Pick<User, "role">) => (u.role === "host" ? "/host" : "/");

/** Where to go once signed in: the saved page (if this account may see it), else home. Clears it. */
export async function afterLogin(u: Pick<User, "role">): Promise<string> {
  const jar = await cookies();
  const next = safeNext(jar.get(NEXT_COOKIE)?.value);
  jar.delete(NEXT_COOKIE);
  if (next && !(next.startsWith("/host") && u.role !== "host")) return next;
  return homeFor(u);
}
