import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt } from "drizzle-orm";
import { db, schema } from "../db";
import type { User } from "../types";
import { isProd } from "./config";
import { sign, unsign } from "./signed";

const COOKIE = "camper_session";
const SESSION_DAYS = 30;
const PENDING_COOKIE = "camper_signup";

const hash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: isProd, sameSite: "lax" as const, path: "/", maxAge });

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ user: schema.users })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, hash(token)), gt(schema.sessions.expiresAt, new Date().toISOString())))
    .limit(1);
  return row?.user ?? null;
}

/** The signed-in user, or off to /login. Pass `next` to come back to this page after logging in. */
export async function requireUser(role?: User["role"], next?: string): Promise<User> {
  const u = await currentUser();
  if (!u) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  if (role && u.role !== role) redirect(`/login?need=${role}`);
  return u;
}

/** Start a session. Only call from a server action or route handler. */
export async function setSession(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
  await db.insert(schema.sessions).values({ id: hash(token), userId, expiresAt });
  // Opportunistic cleanup of expired sessions.
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date().toISOString()));
  const jar = await cookies();
  jar.set(COOKIE, token, cookieOpts(SESSION_DAYS * 86_400));
  jar.delete(PENDING_COOKIE);
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, hash(token)));
  jar.delete(COOKIE);
}

/**
 * A sign-up in progress: someone proved who they are (Google, or a WhatsApp code) but has no account
 * yet. Held in a signed cookie until they finish /signup. `phone` is only set once it is verified.
 */
export interface PendingSignup {
  via: "google" | "whatsapp";
  phone?: string;
  googleSub?: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
}

export async function getPendingSignup(): Promise<PendingSignup | null> {
  return unsign<PendingSignup>((await cookies()).get(PENDING_COOKIE)?.value);
}

export async function setPendingSignup(p: PendingSignup) {
  (await cookies()).set(PENDING_COOKIE, sign(p, 30 * 60), cookieOpts(30 * 60));
}
