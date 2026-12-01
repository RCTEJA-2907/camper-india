import { asc } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { loginAs, signup } from "../actions";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ need?: string }> }) {
  const { need } = await searchParams;
  const users = await db.select().from(schema.users).orderBy(asc(schema.users.role), asc(schema.users.name));

  return (
    <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2">
      {need && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 md:col-span-2">
          That page needs a {need} account.
        </p>
      )}
      <section className="card space-y-4">
        <h1 className="text-xl font-bold">Create an account</h1>
        <form action={signup} className="space-y-3">
          <label className="block"><span className="label">Name</span><input name="name" required className="input" /></label>
          <label className="block"><span className="label">Email</span><input name="email" type="email" required className="input" /></label>
          <label className="block"><span className="label">City</span><input name="city" className="input" /></label>
          <fieldset>
            <span className="label">I want to</span>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                <input type="radio" name="role" value="renter" defaultChecked /> Rent a van
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                <input type="radio" name="role" value="host" /> List my van
              </label>
            </div>
          </fieldset>
          <button className="btn w-full">Continue</button>
        </form>
      </section>

      <section className="card space-y-3">
        <h2 className="text-xl font-bold">Demo accounts</h2>
        <p className="text-sm text-stone-500">Sign in as anyone to try both sides. Real login (phone OTP) comes later.</p>
        <ul className="space-y-2">
          {users.map((u) => (
            <li key={u.id}>
              <form action={loginAs}>
                <input type="hidden" name="userId" value={u.id} />
                <button className="flex w-full items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-left hover:bg-stone-50">
                  <span>{u.name} <span className="text-stone-400">· {u.city}</span></span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${u.role === "host" ? "bg-forest-700/10 text-forest-800" : "bg-brand-100 text-brand-700"}`}>
                    {u.role}
                  </span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
