import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "../db";
import type { User } from "../types";
import type { GoogleProfile } from "./google";
import { homeFor, landingFor, setPendingSignup, setSession } from "./session";
import { flash } from "../flash";

const { users } = schema;

export { homeFor };

/**
 * After Google has vouched for someone: sign in a known account (matched by Google id, then by
 * verified email), or start a sign-up that still needs a verified phone. Returns where to go next.
 */
export async function signInWithGoogle(p: GoogleProfile): Promise<string> {
  let user = await db.query.users.findFirst({ where: eq(users.googleSub, p.sub) });
  if (!user && p.email && p.emailVerified) {
    const byEmail = await db.query.users.findFirst({ where: eq(users.email, p.email) });
    if (byEmail && !byEmail.googleSub) {
      [user] = await db
        .update(users)
        .set({ googleSub: p.sub, avatarUrl: byEmail.avatarUrl ?? p.picture ?? null })
        .where(eq(users.id, byEmail.id))
        .returning();
    }
  }
  if (user) {
    await setSession(user.id, "google", p.email && p.emailVerified ? p.email : null);
    await flash(`Welcome back, ${user.name.split(" ")[0]}`);
    return landingFor(user);
  }
  await setPendingSignup({
    via: "google",
    googleSub: p.sub,
    email: p.email && p.emailVerified ? p.email : undefined,
    name: p.name,
    avatarUrl: p.picture,
  });
  return "/signup";
}
