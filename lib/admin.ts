import "server-only";
import { notFound, redirect } from "next/navigation";
import { currentSession } from "./auth/session";
import { db, schema } from "./db";
import type { User } from "./types";

// The admin area (/admin) is for the Camper India team only. Who counts as an admin comes from
// ADMIN_EMAILS (comma-separated), and only a session started with Google sign-in, where Google
// itself verified that email at that sign-in, gets in. A phone login, a demo login or an email
// someone typed into their profile never does.
const DEFAULT_ADMINS = "ramcharanteja2907@gmail.com";

export const adminEmails = (): string[] =>
  (process.env.ADMIN_EMAILS?.trim() || DEFAULT_ADMINS)
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export type AdminGate =
  | { ok: true; user: User; email: string }
  | { ok: false; reason: "signed_out" | "not_google" | "not_admin"; user: User | null };

/** Is the person on this request an admin? Never throws or redirects; see requireAdmin. */
export async function adminGate(): Promise<AdminGate> {
  const s = await currentSession();
  if (!s) return { ok: false, reason: "signed_out", user: null };
  const email = s.via === "google" ? s.googleEmail?.toLowerCase() : undefined;
  if (email && adminEmails().includes(email)) return { ok: true, user: s.user, email };
  // An admin's account signed in some other way: tell them to use Google. Anyone else: not_admin.
  const maybeAdmin = s.user.email && adminEmails().includes(s.user.email.toLowerCase());
  return { ok: false, reason: maybeAdmin ? "not_google" : "not_admin", user: s.user };
}

export const isAdmin = async () => (await adminGate()).ok;

/**
 * For every admin page and server action. Anyone who isn't an admin gets a plain 404, so the admin
 * area doesn't even show that it exists. Returns the admin and the Google email they signed in with.
 */
export async function requireAdmin(): Promise<{ user: User; email: string }> {
  const g = await adminGate();
  if (!g.ok) notFound();
  return { user: g.user, email: g.email };
}

/**
 * For admin pages: signed out, or an admin signed in some other way than Google, goes to the admin
 * sign-in page; anyone else gets a 404.
 */
export async function requireAdminPage(): Promise<{ user: User; email: string }> {
  const g = await adminGate();
  if (g.ok) return { user: g.user, email: g.email };
  if (g.reason === "not_admin") notFound();
  redirect("/admin/login");
}

export type ModTarget = "van" | "story" | "builder" | "review" | "user";
export type ModAction = "hide" | "restore" | "suspend" | "unsuspend" | "verify" | "unverify" | "approve_claim" | "reject_claim";

/** Write one line to the audit log. */
export async function logAdminAction(
  admin: { user: User; email: string },
  a: { action: ModAction; targetType: ModTarget; targetId: number; targetLabel?: string; reason?: string },
) {
  await db.insert(schema.adminActions).values({
    adminId: admin.user.id,
    adminEmail: admin.email,
    action: a.action,
    targetType: a.targetType,
    targetId: a.targetId,
    targetLabel: (a.targetLabel ?? "").slice(0, 200),
    reason: (a.reason ?? "").slice(0, 1000),
  });
}
