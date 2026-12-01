import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "./db";
import type { User } from "./types";

// Demo auth: a cookie holding the user id. Swap for real auth (phone OTP) before launch.
const COOKIE = "camper_uid";

export async function currentUser(): Promise<User | null> {
  const id = Number((await cookies()).get(COOKIE)?.value);
  if (!id) return null;
  return (await db.query.users.findFirst({ where: eq(schema.users.id, id) })) ?? null;
}

export async function requireUser(role?: User["role"]): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (role && u.role !== role) redirect(`/login?need=${role}`);
  return u;
}

export async function setSession(userId: number) {
  (await cookies()).set(COOKIE, String(userId), { httpOnly: true, sameSite: "lax", path: "/" });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}
