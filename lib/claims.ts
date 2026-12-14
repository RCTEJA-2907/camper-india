import "server-only";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import { db, schema } from "./db";
import type { User } from "./types";
import { whatsappMode } from "./auth/config";

const { builders, builderClaims, users } = schema;

export type Builder = typeof builders.$inferSelect;
export type ClaimMethod = "email" | "phone" | "otp" | "review";

export const isUnclaimed = (b: Pick<Builder, "ownerId">) => b.ownerId === null;

/**
 * How this person can prove the page is theirs, right now:
 * - email: they signed in with Google using the email the business lists publicly;
 * - phone: their verified Camper India number is the business's listed number;
 * - otp: we can send a WhatsApp code to the listed number;
 * - otherwise the Camper India team checks a request by hand.
 */
export function claimOptions(b: Builder, user: User, googleEmail: string | null) {
  const email = b.contactEmail?.toLowerCase() ?? null;
  const emails = [googleEmail, user.email].filter(Boolean).map((e) => e!.toLowerCase());
  return {
    email: !!email && emails.includes(email),
    phone: !!b.phone && user.phone === b.phone,
    otp: !!b.phone && whatsappMode() !== "off",
  };
}

/**
 * Hand an unclaimed page to `userId`. Gives a renter account the role that fits the page, so they land on
 * their dashboard after signing in. Returns an error message, or null when the page is now theirs.
 */
export async function giveClaim(builderId: number, userId: number, method: ClaimMethod, decidedBy?: string): Promise<string | null> {
  const owner = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!owner) return "That account doesn't exist any more.";
  const other = await db.query.builders.findFirst({ where: eq(builders.ownerId, userId), columns: { id: true, name: true } });
  if (other && other.id !== builderId) return `This account already manages ${other.name}. Each account can manage one business page; sign in with another account to claim this one.`;

  return db.transaction(async (tx) => {
    const now = new Date().toISOString();
    const [b] = await tx
      .update(builders)
      .set({ ownerId: userId, claimedAt: now, updatedAt: now })
      .where(and(eq(builders.id, builderId), isNull(builders.ownerId)))
      .returning({ kind: builders.kind });
    if (!b) return "Someone has already claimed this page. If it's yours, ask us to check.";
    if (owner.role === "renter") await tx.update(users).set({ role: b.kind === "rental" ? "host" : "builder" }).where(eq(users.id, userId));
    // The claim on record, and close any other waiting claims for this page.
    const open = await tx.query.builderClaims.findFirst({
      where: and(eq(builderClaims.builderId, builderId), eq(builderClaims.userId, userId), eq(builderClaims.kind, "claim"), eq(builderClaims.status, "pending")),
    });
    if (open) await tx.update(builderClaims).set({ status: "approved", decidedAt: now, decidedBy: decidedBy ?? method }).where(eq(builderClaims.id, open.id));
    else await tx.insert(builderClaims).values({ builderId, userId, kind: "claim", method, status: "approved", name: owner.name, decidedAt: now, decidedBy: decidedBy ?? method });
    await tx
      .update(builderClaims)
      .set({ status: "rejected", decidedAt: now, decidedBy: "claimed by someone else" })
      .where(and(eq(builderClaims.builderId, builderId), eq(builderClaims.kind, "claim"), eq(builderClaims.status, "pending"), ne(builderClaims.userId, userId)));
    return null;
  });
}

/** This person's waiting claim for a page, if any. */
export const pendingClaimOf = (builderId: number, userId: number) =>
  db.query.builderClaims.findFirst({
    where: and(eq(builderClaims.builderId, builderId), eq(builderClaims.userId, userId), eq(builderClaims.kind, "claim"), eq(builderClaims.status, "pending")),
    orderBy: desc(builderClaims.createdAt),
  });
