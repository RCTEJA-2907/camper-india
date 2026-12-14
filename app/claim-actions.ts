"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { cookies } from "next/headers";
import { NEXT_COOKIE, clearSession, currentSession, currentUser, nextCookieOpts, requireUser } from "@/lib/auth/session";
import { sendOtp, verifyOtp } from "@/lib/auth/otp";
import { claimOptions, giveClaim, pendingClaimOf } from "@/lib/claims";
import { maskPhone } from "@/lib/phone";
import { flash } from "@/lib/flash";
import type { ActionResult } from "@/lib/flash-shared";

const { builders, builderClaims } = schema;
const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max);

/** The unclaimed page named in the form, and the signed-in person (or off to sign in, then back here). */
async function load(fd: FormData) {
  const slug = str(fd, "slug", 80);
  const user = await requireUser(undefined, `/builders/${slug}/claim`);
  const session = await currentSession();
  const b = await db.query.builders.findFirst({ where: eq(builders.slug, slug) });
  if (!b || b.hiddenAt) redirect("/builders");
  if (b.ownerId === user.id) redirect(`/builders/${slug}`);
  return { b, user, googleEmail: session?.googleEmail ?? null };
}

async function done(slug: string, name: string, kind: string) {
  revalidatePath("/builders");
  revalidatePath(`/builders/${slug}`);
  await flash(`${name} is yours now`, {
    detail: kind === "rental"
      ? "Check your details, then add your vans so travellers can book them."
      : "Check your details and add photos of your builds. You can also add the vans you've built.",
    href: kind === "rental" ? "/host/vans/new" : `/builders/${slug}`,
    cta: kind === "rental" ? "Add a van" : "See your page",
  });
  redirect("/workshop/profile");
}

/** Claim on the spot when the signed-in account matches the business's listed email or phone. */
export async function claimByMatch(fd: FormData): Promise<ActionResult> {
  const { b, user, googleEmail } = await load(fd);
  if (b.ownerId) return { error: "Someone has already claimed this page. If it's yours, ask us to check below." };
  const can = claimOptions(b, user, googleEmail);
  const method = can.email ? "email" : can.phone ? "phone" : null;
  if (!method) return { error: "Your account's email and phone don't match this business's listed contacts. Use one of the other ways below." };
  const err = await giveClaim(b.id, user.id, method);
  if (err) return { error: err };
  await done(b.slug, b.name, b.kind);
}

/** Send a WhatsApp code to the business's listed number. */
export async function sendClaimCode(fd: FormData): Promise<ActionResult> {
  const { b, user, googleEmail } = await load(fd);
  if (b.ownerId) return { error: "Someone has already claimed this page." };
  if (!claimOptions(b, user, googleEmail).otp || !b.phone) return { error: "We can't send WhatsApp codes right now. Ask us to check instead." };
  const r = await sendOtp(b.phone);
  if (!r.ok) return { error: r.error };
  return { ok: `Code sent on WhatsApp to ${maskPhone(b.phone)}${r.devCode ? ` (dev code: ${r.devCode})` : ""}` };
}

/** Check the WhatsApp code sent to the listed number, and claim. */
export async function verifyClaimCode(fd: FormData): Promise<ActionResult> {
  const { b, user } = await load(fd);
  if (b.ownerId) return { error: "Someone has already claimed this page." };
  if (!b.phone || !(await verifyOtp(b.phone, str(fd, "code", 10).replace(/\D/g, "")))) return { error: "That code didn't work. Check it, or send a new one." };
  const err = await giveClaim(b.id, user.id, "otp");
  if (err) return { error: err };
  await done(b.slug, b.name, b.kind);
}

/** Ask the Camper India team to check by hand (for businesses whose listed email or phone they can't use). */
export async function requestClaimReview(fd: FormData): Promise<ActionResult> {
  const { b, user } = await load(fd);
  if (b.ownerId) return { error: "Someone has already claimed this page." };
  const name = str(fd, "name", 80);
  const role = str(fd, "role", 80);
  const contact = str(fd, "contact", 120);
  if (!name || !contact) return { error: "Add your name and a phone or email we can reach you on." };
  if (await pendingClaimOf(b.id, user.id)) return { error: "We already have your request. We'll be in touch soon." };
  await db.insert(builderClaims).values({ builderId: b.id, userId: user.id, kind: "claim", method: "review", name, role, contact, note: str(fd, "note", 1000) });
  await flash("Thanks, we'll check and get back to you", { detail: `We usually confirm within a day, then ${b.name} is yours to edit.` });
  redirect(`/builders/${b.slug}`);
}

/** Anyone (signed in or not) can ask for a prefilled page to be corrected or taken down. */
export async function requestRemoval(fd: FormData): Promise<ActionResult> {
  const slug = str(fd, "slug", 80);
  const b = await db.query.builders.findFirst({ where: eq(builders.slug, slug) });
  if (!b || b.hiddenAt) redirect("/builders");
  const name = str(fd, "name", 80);
  const contact = str(fd, "contact", 120);
  if (!name || !contact) return { error: "Add your name and a phone or email we can reach you on." };
  const user = await currentUser();
  await db.insert(builderClaims).values({
    builderId: b.id, userId: user?.id ?? null, kind: str(fd, "what") === "fix" ? "fix" : "remove", method: "review",
    name, role: str(fd, "role", 80), contact, note: str(fd, "note", 1000),
  });
  await flash("Thanks, we've got your request", { detail: "The Camper India team will look at it within a day." });
  redirect(`/builders/${b.slug}`);
}

/** Sign out, then sign back in (e.g. with the business's Google account) and return to the claim page. */
export async function switchAccountToClaim(fd: FormData) {
  const slug = str(fd, "slug", 80).replace(/[^\w-]/g, "");
  await clearSession();
  (await cookies()).set(NEXT_COOKIE, `/builders/${slug}/claim`, nextCookieOpts());
  redirect("/login");
}
