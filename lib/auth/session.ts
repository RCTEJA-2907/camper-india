import "server-only";
import { cache } from "react";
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
export const NEXT_COOKIE = "camper_next";

const hash = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: isProd, sameSite: "lax" as const, path: "/", maxAge });

export type SessionVia = "google" | "whatsapp" | "demo" | "other";

/** The signed-in user and how they signed in. Suspended accounts count as signed out. Once per request. */
export const currentSession = cache(async (): Promise<{ user: User; via: SessionVia; googleEmail: string | null } | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ user: schema.users, via: schema.sessions.via, googleEmail: schema.sessions.googleEmail })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, hash(token)), gt(schema.sessions.expiresAt, new Date().toISOString())))
    .limit(1);
  if (!row || row.user.suspendedAt) return null;
  return { user: row.user, via: row.via as SessionVia, googleEmail: row.googleEmail };
});

export async function currentUser(): Promise<User | null> {
  return (await currentSession())?.user ?? null;
}

/** The signed-in user, or off to log in. Pass `back` to return to that page after logging in. */
export async function requireUser(role?: User["role"], back?: string): Promise<User> {
  const u = await currentUser();
  if (!u) redirect(back ? `/api/auth/next?to=${encodeURIComponent(back)}` : "/login");
  if (role && u.role !== role) redirect(`/login?need=${role}`);
  return u;
}

/** Can list and manage vans: hosts, and builders (who list the vans they built). */
export async function canHost(u: User | null): Promise<boolean> {
  if (!u) return false;
  if (u.role === "host") return true;
  return !!(await db.query.builders.findFirst({ where: eq(schema.builders.ownerId, u.id), columns: { id: true } }));
}

/** A host or a builder, or off to log in. */
export async function requireHost(back?: string): Promise<User> {
  const u = await requireUser(undefined, back);
  if (!(await canHost(u))) redirect("/login?need=host");
  return u;
}

/**
 * Start a session. Only call from a server action or route handler. `via` says how they proved who
 * they are; for Google, pass the email Google verified this time (the admin area checks it).
 * Suspended accounts are turned away to /login instead.
 */
export async function setSession(userId: number, via: SessionVia, googleEmail?: string | null) {
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, userId), columns: { suspendedAt: true } });
  if (u?.suspendedAt) {
    (await cookies()).delete(PENDING_COOKIE);
    redirect("/login?error=suspended");
  }
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
  await db.insert(schema.sessions).values({ id: hash(token), userId, expiresAt, via, googleEmail: via === "google" ? googleEmail ?? null : null });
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

/** Only same-site paths, so the "after login" cookie can't send people off to another site. */
export const safeNext = (to: string | null | undefined) => (to && /^\/(?![/\\])/.test(to) ? to.slice(0, 300) : null);

/** Remember where to go after logging in (set by /api/auth/next). */
export async function peekNext(): Promise<string | null> {
  return safeNext((await cookies()).get(NEXT_COOKIE)?.value);
}

/** Where to send someone who just logged in: the page they were heading to, else their home. */
export async function landingFor(u: Pick<User, "role">): Promise<string> {
  const jar = await cookies();
  const next = safeNext(jar.get(NEXT_COOKIE)?.value);
  if (next) jar.delete(NEXT_COOKIE);
  return next ?? homeFor(u);
}

export const homeFor = (u: Pick<User, "role">) => (u.role === "host" ? "/host" : u.role === "builder" ? "/workshop" : "/");
export const nextCookieOpts = () => cookieOpts(30 * 60);
