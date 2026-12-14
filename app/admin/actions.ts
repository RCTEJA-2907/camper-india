"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull, like } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { adminEmails, logAdminAction, requireAdmin, type ModTarget } from "@/lib/admin";
import type { ActionResult } from "@/lib/flash-shared";
import { giveClaim } from "@/lib/claims";

// Every action here starts with requireAdmin(): the admin pages are hidden from others too, but these
// endpoints can be called directly, so each one checks again on the server. Nothing is ever deleted:
// content is hidden (and can be restored) and every change is written to admin_actions.

const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max);
const id = (fd: FormData, k = "id") => {
  const n = Number(fd.get(k));
  return Number.isInteger(n) && n > 0 ? n : 0;
};

/** "Fake or scam listing", or "Other: <note>", or the preset plus a note. */
function reasonFrom(fd: FormData): string | null {
  const preset = str(fd, "reason", 100);
  const note = str(fd, "note", 900);
  if (!preset) return null;
  if (preset === "Other") return note ? note : null;
  return note ? `${preset}: ${note}` : preset;
}

const { vans, stories, builders, reviews, users, sessions } = schema;

type Hideable = Exclude<ModTarget, "user">;
const TABLES = {
  van: { table: vans, label: (r: { title: string }) => r.title },
  story: { table: stories, label: (r: { title: string }) => r.title },
  builder: { table: builders, label: (r: { name: string }) => r.name },
  review: { table: reviews, label: (r: { comment: string; rating: number }) => `${r.rating}★ ${r.comment}`.slice(0, 120) },
} as const;

async function labelOf(type: Hideable, targetId: number): Promise<string | null> {
  switch (type) {
    case "van": { const r = await db.query.vans.findFirst({ where: eq(vans.id, targetId) }); return r ? TABLES.van.label(r) : null; }
    case "story": { const r = await db.query.stories.findFirst({ where: eq(stories.id, targetId) }); return r ? TABLES.story.label(r) : null; }
    case "builder": { const r = await db.query.builders.findFirst({ where: eq(builders.id, targetId) }); return r ? TABLES.builder.label(r) : null; }
    case "review": { const r = await db.query.reviews.findFirst({ where: eq(reviews.id, targetId) }); return r ? TABLES.review.label(r) : null; }
  }
}

/** Hiding something changes lists all over the site. */
const revalidatePublic = () => revalidatePath("/", "layout");

/** Hide or restore a van, story, workshop page or review. */
export async function setHidden(fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const type = str(fd, "type") as Hideable;
  if (!(type in TABLES)) return { error: "Unknown item." };
  const targetId = id(fd);
  const hide = str(fd, "hide") === "1";
  const reason = hide ? reasonFrom(fd) : null;
  if (hide && !reason) return { error: "Pick a reason (and add a note for \"Other\")." };
  const label = await labelOf(type, targetId);
  if (label === null) return { error: "That item doesn't exist any more." };

  const { table } = TABLES[type];
  await db
    .update(table)
    .set(hide ? { hiddenAt: new Date().toISOString(), hiddenReason: reason } : { hiddenAt: null, hiddenReason: null })
    .where(eq(table.id, targetId));
  await logAdminAction(admin, { action: hide ? "hide" : "restore", targetType: type, targetId, targetLabel: label, reason: reason ?? str(fd, "note", 900) });
  revalidatePublic();
  return { ok: hide ? `Hidden: ${label}` : `Restored: ${label}` };
}

/** Suspend a user (signs them out everywhere, blocks sign-in, optionally hides everything they posted) or lift it. */
export async function setSuspended(fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const userId = id(fd);
  const suspend = str(fd, "suspend") === "1";
  const u = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!u) return { error: "That account doesn't exist." };
  if (u.id === admin.user.id) return { error: "You can't suspend your own account." };
  if (u.email && adminEmails().includes(u.email.toLowerCase())) return { error: "That's an admin account. Remove it from ADMIN_EMAILS first." };

  if (!suspend) {
    const restore = fd.get("restore_content") === "on";
    let restored = 0;
    await db.transaction(async (tx) => {
      await tx.update(users).set({ suspendedAt: null, suspendedReason: null }).where(eq(users.id, userId));
      if (restore) {
        // Only what the suspension hid; things hidden on their own stay hidden.
        const bySuspension = (t: typeof vans | typeof stories | typeof builders | typeof reviews) => like(t.hiddenReason, "Account suspended:%");
        const set = { hiddenAt: null, hiddenReason: null };
        const rows = await Promise.all([
          tx.update(vans).set(set).where(and(eq(vans.hostId, userId), bySuspension(vans))).returning({ id: vans.id }),
          tx.update(stories).set(set).where(and(eq(stories.authorId, userId), bySuspension(stories))).returning({ id: stories.id }),
          tx.update(builders).set(set).where(and(eq(builders.ownerId, userId), bySuspension(builders))).returning({ id: builders.id }),
          tx.update(reviews).set(set).where(and(eq(reviews.userId, userId), bySuspension(reviews))).returning({ id: reviews.id }),
        ]);
        restored = rows.reduce((n, r) => n + r.length, 0);
      }
    });
    await logAdminAction(admin, {
      action: "unsuspend", targetType: "user", targetId: userId, targetLabel: u.name,
      reason: restore ? `Restored ${restored} posts hidden by the suspension` : "",
    });
    revalidatePublic();
    return { ok: `${u.name} can sign in again${restore ? `; ${restored} posts restored` : ""}` };
  }

  const reason = reasonFrom(fd);
  if (!reason) return { error: "Pick a reason (and add a note for \"Other\")." };
  const now = new Date().toISOString();
  const hideAll = fd.get("hide_content") === "on";
  let hidden = 0;
  await db.transaction(async (tx) => {
    await tx.update(users).set({ suspendedAt: now, suspendedReason: reason }).where(eq(users.id, userId));
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    if (hideAll) {
      const why = `Account suspended: ${reason}`;
      const set = { hiddenAt: now, hiddenReason: why };
      const rows = await Promise.all([
        tx.update(vans).set(set).where(and(eq(vans.hostId, userId), isNull(vans.hiddenAt))).returning({ id: vans.id }),
        tx.update(stories).set(set).where(and(eq(stories.authorId, userId), isNull(stories.hiddenAt))).returning({ id: stories.id }),
        tx.update(builders).set(set).where(and(eq(builders.ownerId, userId), isNull(builders.hiddenAt))).returning({ id: builders.id }),
        tx.update(reviews).set(set).where(and(eq(reviews.userId, userId), isNull(reviews.hiddenAt))).returning({ id: reviews.id }),
      ]);
      hidden = rows.reduce((n, r) => n + r.length, 0);
    }
  });
  await logAdminAction(admin, {
    action: "suspend", targetType: "user", targetId: userId, targetLabel: u.name,
    reason: hideAll ? `${reason} (also hid ${hidden} of their posts)` : reason,
  });
  revalidatePublic();
  return { ok: `${u.name} is suspended${hideAll ? ` and ${hidden} of their posts are hidden` : ""}` };
}

/** Give or take away a workshop's "Verified" tick. */
export async function setVerified(fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const builderId = id(fd);
  const verified = str(fd, "verified") === "1";
  const [b] = await db.update(builders).set({ verified }).where(eq(builders.id, builderId)).returning({ name: builders.name });
  if (!b) return { error: "That workshop doesn't exist any more." };
  await logAdminAction(admin, { action: verified ? "verify" : "unverify", targetType: "builder", targetId: builderId, targetLabel: b.name });
  revalidatePublic();
  return { ok: verified ? `${b.name} is now verified` : `Removed the verified tick from ${b.name}` };
}

/**
 * Decide a waiting request about a builder page (/admin/claims): hand a claimed page to its owner,
 * take a page down at the business's request, mark a correction as done, or turn a request down.
 */
export async function decideClaim(fd: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const claim = await db.query.builderClaims.findFirst({ where: eq(schema.builderClaims.id, id(fd)) });
  if (!claim) return { error: "That request doesn't exist any more." };
  if (claim.status !== "pending") return { error: "Someone has already dealt with that request." };
  const b = await db.query.builders.findFirst({ where: eq(builders.id, claim.builderId) });
  if (!b) return { error: "That page doesn't exist any more." };
  const approve = str(fd, "decision") === "approve";
  const note = str(fd, "note", 900);
  const now = new Date().toISOString();
  const close = (status: "approved" | "rejected") =>
    db.update(schema.builderClaims).set({ status, decidedAt: now, decidedBy: admin.email }).where(eq(schema.builderClaims.id, claim.id));

  if (!approve) {
    await close("rejected");
    if (claim.kind === "claim") await logAdminAction(admin, { action: "reject_claim", targetType: "builder", targetId: b.id, targetLabel: b.name, reason: note || `Claim by ${claim.name}` });
    revalidatePath("/admin/claims");
    return { ok: "Request turned down" };
  }

  if (claim.kind === "claim") {
    if (!claim.userId) return { error: "The account that asked no longer exists." };
    const err = await giveClaim(b.id, claim.userId, "review", admin.email);
    if (err) return { error: err };
    await logAdminAction(admin, { action: "approve_claim", targetType: "builder", targetId: b.id, targetLabel: b.name, reason: note || `Claimed by ${claim.name}` });
    revalidatePublic();
    return { ok: `${b.name} now belongs to ${claim.name}` };
  }
  if (claim.kind === "remove") {
    const reason = `Owner asked us to remove it${note ? `: ${note}` : ""}`;
    await db.update(builders).set({ hiddenAt: now, hiddenReason: reason }).where(eq(builders.id, b.id));
    await close("approved");
    await logAdminAction(admin, { action: "hide", targetType: "builder", targetId: b.id, targetLabel: b.name, reason });
    revalidatePublic();
    return { ok: `Hidden: ${b.name}` };
  }
  await close("approved");
  revalidatePath("/admin/claims");
  return { ok: "Marked as done" };
}
