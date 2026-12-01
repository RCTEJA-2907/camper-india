import { asc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { loginAs, signup } from "../actions";
import { Avatar } from "../components/Avatar";
import { Logo } from "../components/Logo";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ need?: string }> }) {
  const { need } = await searchParams;
  const users = await db.select().from(schema.users).orderBy(asc(schema.users.role), asc(schema.users.name));

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-[0_30px_60px_-30px_rgba(28,25,23,0.4)] ring-1 ring-stone-900/[0.06] lg:grid-cols-[1fr_1.1fr]">
      <section className="bg-night relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <img src="/seed/van1-camp.svg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/40 to-transparent" />
        <div className="relative"><Logo light /></div>
        <div className="relative space-y-3">
          <h1 className="text-4xl leading-tight font-extrabold">The road is calling. <span className="text-sunset">Pack light.</span></h1>
          <p className="text-white/75">Rent a home on wheels or earn from yours. One account, both sides.</p>
        </div>
      </section>

      <div className="space-y-8 p-6 sm:p-10">
        {need && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200">
            That page needs a {need} account.
          </p>
        )}
        <section className="space-y-4">
          <div>
            <p className="eyebrow">Welcome</p>
            <h2 className="mt-1 text-3xl font-extrabold">Create an account</h2>
          </div>
          <form action={signup} className="space-y-3">
            <label className="block"><span className="label">Name</span><input name="name" required className="input" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="label">Email</span><input name="email" type="email" required className="input" /></label>
              <label className="block"><span className="label">City</span><input name="city" className="input" /></label>
            </div>
            <fieldset>
              <span className="label">I want to</span>
              <div className="grid grid-cols-2 gap-3">
                {([["renter", "Rent a van", "Find your next road trip"], ["host", "List my van", "Earn when you're not using it"]] as const).map(([v, t, d], i) => (
                  <label key={v} className="cursor-pointer rounded-2xl p-4 ring-1 ring-stone-200 transition hover:ring-stone-400 has-[:checked]:bg-brand-50 has-[:checked]:ring-2 has-[:checked]:ring-brand-500">
                    <input type="radio" name="role" value={v} defaultChecked={i === 0} className="sr-only" />
                    <span className="block font-bold">{t}</span>
                    <span className="block text-xs text-stone-500">{d}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="btn w-full py-3">Continue</button>
          </form>
        </section>

        <section className="space-y-3 border-t border-stone-100 pt-8">
          <h2 className="font-display text-xl font-bold">Or jump in with a demo account</h2>
          <p className="text-sm text-stone-500">Sign in as anyone to try both sides. Real login (phone OTP) comes later.</p>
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
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${u.role === "host" ? "bg-forest-50 text-forest-700" : "bg-brand-50 text-brand-700"}`}>
                      {u.role}
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
