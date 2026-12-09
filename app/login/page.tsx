import { asc } from "drizzle-orm";
import { FlaskConical } from "lucide-react";
import { db, schema } from "@/lib/db";
import { authConfig, googleMode, whatsappMode } from "@/lib/auth/config";
import { loginAs } from "../actions";
import { Avatar } from "../components/Avatar";
import { AuthShell } from "./AuthShell";
import { GoogleIcon } from "./BrandIcons";
import { PhoneCodeForm } from "./PhoneCodeForm";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  google: "Google sign-in didn't go through. Try again, or use WhatsApp.",
  google_off: "Google sign-in isn't available right now. Use WhatsApp instead.",
  expired: "Your sign-up timed out. Please start again.",
  suspended: "This account has been suspended. If you think this is a mistake, contact the Camper India team.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ need?: string; error?: string }> }) {
  const { need, error } = await searchParams;
  const google = googleMode();
  const whatsapp = whatsappMode();
  const users = authConfig.demoLogin
    ? await db.select().from(schema.users).orderBy(asc(schema.users.role), asc(schema.users.name))
    : [];
  const mocked = [google === "mock" && "Google", whatsapp === "mock" && "WhatsApp"].filter(Boolean);

  return (
    <AuthShell
      title={<>The road is calling. <span className="text-sunset">Pack light.</span></>}
      subtitle="Rent a home on wheels or earn from yours. Renters and hosts use the same login."
    >
      {need && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200">
          That page needs a {need} account.
        </p>
      )}
      {error && ERRORS[error] && (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800 ring-1 ring-rose-200">{ERRORS[error]}</p>
      )}

      <section className="space-y-5">
        <div>
          <p className="eyebrow">Welcome</p>
          <h2 className="mt-1 text-3xl font-extrabold">Log in or sign up</h2>
        </div>

        {google !== "off" && (
          <>
            <a href="/api/auth/google" className="btn-outline w-full gap-3 py-3 text-base">
              <GoogleIcon /> Continue with Google
            </a>
            <div className="flex items-center gap-3 text-xs font-semibold tracking-wider text-stone-400 uppercase">
              <span className="h-px flex-1 bg-stone-200" /> or use your phone <span className="h-px flex-1 bg-stone-200" />
            </div>
          </>
        )}

        {whatsapp !== "off" ? (
          <PhoneCodeForm purpose="login" />
        ) : (
          <p className="text-sm text-stone-500">WhatsApp login isn&apos;t set up yet.</p>
        )}

        <p className="text-xs leading-relaxed text-stone-500">
          Every account needs a verified mobile number, so hosts and renters can reach each other on the road.
          New here? We&apos;ll set up your account after you verify.
        </p>

        {mocked.length > 0 && (
          <p className="flex items-start gap-2 rounded-xl bg-stone-50 px-4 py-3 text-xs text-stone-600 ring-1 ring-stone-200">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
            <span>
              <span className="font-bold">Dev mode:</span> {mocked.join(" and ")} {mocked.length > 1 ? "are" : "is"} simulated.
              Add the keys from <code>.env.example</code> to use the real thing.
            </span>
          </p>
        )}
      </section>

      {users.length > 0 && (
        <section className="space-y-3 border-t border-stone-100 pt-8">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            Demo accounts <span className="rounded-full bg-stone-100 px-2 py-0.5 font-sans text-[11px] font-bold tracking-wide text-stone-500 uppercase">dev only</span>
          </h2>
          <p className="text-sm text-stone-500">Skip the code and jump in as anyone to try both sides. Hidden in production.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {users.map((u) => (
              <li key={u.id}>
                <form action={loginAs}>
                  <input type="hidden" name="userId" value={u.id} />
                  <button className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left ring-1 ring-stone-200 transition hover:bg-stone-50 hover:ring-stone-900">
                    <Avatar name={u.name} size="sm" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-sm font-bold">{u.name}</span>
                      <span className="block text-xs text-stone-500">{u.city}</span>
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${u.role === "host" ? "bg-forest-50 text-forest-700" : u.role === "builder" ? "bg-violet-50 text-violet-700" : "bg-brand-50 text-brand-700"}`}>
                      {u.role}
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AuthShell>
  );
}
