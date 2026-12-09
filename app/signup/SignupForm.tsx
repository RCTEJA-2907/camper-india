"use client";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { completeSignup, type SignupState } from "../login/actions";

export function SignupForm({ name, email, askPhone, defaultRole = "renter" }: { name?: string; email?: string; askPhone?: boolean; defaultRole?: "renter" | "host" | "builder" }) {
  const [state, action, pending] = useActionState(completeSignup, {} as SignupState);
  return (
    <form action={action} className="space-y-3">
      <label className="block"><span className="label">Your name</span><input name="name" defaultValue={name} required autoComplete="name" className="input" /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">City</span><input name="city" autoComplete="address-level2" placeholder="e.g. Pune" className="input" /></label>
        {email ? (
          <div><span className="label">Email</span><p className="truncate rounded-xl bg-stone-50 px-4 py-2.5 text-sm text-stone-600 ring-1 ring-stone-200">{email}</p></div>
        ) : (
          <label className="block"><span className="label">Email (optional)</span><input name="email" type="email" autoComplete="email" className="input" /></label>
        )}
      </div>
      {askPhone && (
        <label className="block">
          <span className="label">Mobile number (optional)</span>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" className="input" />
          <span className="mt-1 block text-xs text-stone-500">So hosts and renters can reach you about a trip. We&apos;ll ask you to verify it on WhatsApp later.</span>
        </label>
      )}
      <fieldset>
        <span className="label">I want to</span>
        <div className="grid gap-3 sm:grid-cols-3">
          {([["renter", "Rent a van", "Find your next road trip"], ["host", "List my van", "Earn when you're not using it"], ["builder", "Build vans", "Get quote requests for your workshop"]] as const).map(([v, t, d]) => (
            <label key={v} className="cursor-pointer rounded-2xl p-4 ring-1 ring-stone-200 transition hover:ring-stone-400 has-[:checked]:bg-brand-50 has-[:checked]:ring-2 has-[:checked]:ring-brand-500">
              <input type="radio" name="role" value={v} defaultChecked={v === defaultRole} className="sr-only" />
              <span className="block font-bold">{t}</span>
              <span className="block text-xs text-stone-500">{d}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p className="text-sm font-medium text-rose-600">{state.error}</p>}
      <button disabled={pending} className="btn w-full py-3">
        {pending && <Loader2 className="h-5 w-5 animate-spin" />} Create my account
      </button>
    </form>
  );
}
