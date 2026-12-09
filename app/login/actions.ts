"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import { sendOtp, verifyOtp } from "@/lib/auth/otp";
import { getPendingSignup, setPendingSignup, setSession } from "@/lib/auth/session";
import { signInWithGoogle } from "@/lib/auth/signin";
import { landingFor } from "@/lib/auth/session";
import { googleMode, phoneVerificationRequired } from "@/lib/auth/config";
import { flash } from "@/lib/flash";

const { users } = schema;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export type CodeState = { step: "phone" | "code"; phone?: string; error?: string; devCode?: string; sentAt?: number };

/** Step 1 of WhatsApp sign-in (and of phone verification at sign-up): send a code. */
export async function requestCode(_prev: CodeState, fd: FormData): Promise<CodeState> {
  const phone = normalizePhone(str(fd, "phone"));
  if (!phone) return { step: "phone", error: "Enter a valid mobile number, e.g. 98765 43210." };
  const sent = await sendOtp(phone);
  if (!sent.ok) return { step: _prev.phone === phone ? "code" : "phone", phone, error: sent.error };
  return { step: "code", phone, devCode: sent.devCode, sentAt: Date.now() };
}

/** Step 2 on /login: a correct code signs you in, or starts a sign-up for a new number. */
export async function verifyLoginCode(prev: CodeState, fd: FormData): Promise<CodeState> {
  const phone = normalizePhone(str(fd, "phone"));
  if (!phone || !(await verifyOtp(phone, str(fd, "code"))))
    return { ...prev, step: "code", error: "That code is wrong or has expired." };
  const user = await db.query.users.findFirst({ where: eq(users.phone, phone) });
  if (user) {
    await setSession(user.id, "whatsapp");
    await flash(`Welcome back, ${user.name.split(" ")[0]}`);
    redirect(await landingFor(user));
  }
  await setPendingSignup({ via: "whatsapp", phone });
  redirect("/signup");
}

/** Step 2 on /signup (Google sign-ups): verify the phone number they added. */
export async function verifySignupPhone(prev: CodeState, fd: FormData): Promise<CodeState> {
  const pending = await getPendingSignup();
  if (!pending) redirect("/login?error=expired");
  const phone = normalizePhone(str(fd, "phone"));
  if (!phone || !(await verifyOtp(phone, str(fd, "code"))))
    return { ...prev, step: "code", error: "That code is wrong or has expired." };

  // The number already has an account (e.g. they joined with WhatsApp before): link Google to it.
  const existing = await db.query.users.findFirst({ where: eq(users.phone, phone) });
  if (existing) {
    if (pending.googleSub && existing.googleSub && existing.googleSub !== pending.googleSub)
      return { step: "phone", error: "That number is already linked to a different Google account." };
    if (pending.googleSub && !existing.googleSub) {
      const emailFree = pending.email && !existing.email &&
        !(await db.query.users.findFirst({ where: eq(users.email, pending.email) }));
      await db
        .update(users)
        .set({ googleSub: pending.googleSub, avatarUrl: existing.avatarUrl ?? pending.avatarUrl ?? null, ...(emailFree ? { email: pending.email } : {}) })
        .where(eq(users.id, existing.id));
    }
    await setSession(existing.id, pending.via, pending.email);
    await flash(`Welcome back, ${existing.name.split(" ")[0]}`, pending.googleSub ? { detail: "Your Google account is now linked, so you can sign in with either." } : {});
    redirect(await landingFor(existing));
  }
  await setPendingSignup({ ...pending, phone });
  redirect("/signup");
}

export async function changeSignupPhone() {
  const pending = await getPendingSignup();
  if (!pending) redirect("/login?error=expired");
  if (pending.via === "google") await setPendingSignup({ ...pending, phone: undefined });
  redirect(pending.via === "google" ? "/signup" : "/login");
}

export type SignupState = { error?: string };

/**
 * Last step: name, role and city. Needs a verified phone in the pending sign-up, unless phone
 * verification is switched off; then a Google sign-up may leave an unverified number (or none).
 */
export async function completeSignup(_prev: SignupState, fd: FormData): Promise<SignupState> {
  const pending = await getPendingSignup();
  if (!pending) redirect("/login?error=expired");
  let unverifiedPhone: string | null = null;
  if (!pending.phone) {
    if (phoneVerificationRequired() || pending.via !== "google") return { error: "Verify your phone number first." };
    const typed = str(fd, "phone");
    unverifiedPhone = typed ? normalizePhone(typed) : null;
    if (typed && !unverifiedPhone) return { error: "Enter a valid mobile number, e.g. 98765 43210, or leave it empty." };
  }
  const name = str(fd, "name");
  if (!name) return { error: "Tell us your name." };
  const role = (["host", "builder"] as const).find((r) => r === str(fd, "role")) ?? "renter";
  // Google sign-ups keep their Google email; WhatsApp sign-ups may add one.
  const email = pending.email ?? (str(fd, "email").toLowerCase() || null);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email doesn't look right." };
  if (email && !pending.email && (await db.query.users.findFirst({ where: eq(users.email, email) })))
    return { error: "That email is already used by another account." };

  const [u] = await db
    .insert(users)
    .values({
      name,
      role,
      city: str(fd, "city") || null,
      phone: pending.phone ?? null,
      phoneVerifiedAt: pending.phone ? new Date().toISOString() : null,
      unverifiedPhone,
      email,
      googleSub: pending.googleSub ?? null,
      avatarUrl: pending.avatarUrl ?? null,
    })
    .onConflictDoNothing()
    .returning();
  if (!u) return { error: "An account with this phone number or email already exists. Log in instead." };
  await setSession(u.id, pending.via, pending.email);
  await flash(`Welcome to Camper India, ${u.name.split(" ")[0]}!`, {
    detail: u.role === "builder" ? "Next, set up your workshop page." : u.role === "host" ? "List your first van whenever you're ready." : "Find a van for your next road trip.",
  });
  redirect(await landingFor(u));
}

/** Development stand-in for Google when GOOGLE_CLIENT_ID isn't set. */
export async function googleMockSignIn(fd: FormData) {
  if (googleMode() !== "mock") redirect("/login");
  const email = str(fd, "email").toLowerCase();
  if (!email) redirect("/login/google-mock");
  redirect(await signInWithGoogle({ sub: `mock-${email}`, email, emailVerified: true, name: str(fd, "name") || undefined }));
}
