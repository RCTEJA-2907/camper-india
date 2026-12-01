import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getPendingSignup } from "@/lib/auth/session";
import { formatPhone } from "@/lib/phone";
import { changeSignupPhone } from "../login/actions";
import { phoneVerificationRequired } from "@/lib/auth/config";
import { peekNext } from "@/lib/auth/next";
import { Avatar } from "../components/Avatar";
import { AuthShell } from "../login/AuthShell";
import { GoogleIcon } from "../login/BrandIcons";
import { PhoneCodeForm } from "../login/PhoneCodeForm";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default async function Signup() {
  const p = await getPendingSignup();
  if (!p) redirect("/login");
  // With phone verification switched off, Google sign-ups go straight to their details.
  const skipPhone = !p.phone && p.via === "google" && !phoneVerificationRequired();
  const step = p.phone || skipPhone ? 2 : 1;
  // Came from a host page (e.g. the "list your van" link): start them off as a host.
  const defaultRole = (await peekNext())?.startsWith("/host") ? "host" : "renter";

  return (
    <AuthShell
      title={<>Almost there. <span className="text-sunset">One last thing.</span></>}
      subtitle={skipPhone ? "Tell us a little about you and you're in." : "Hosts and renters share a verified mobile number, so plans and pick-ups never get lost."}
    >
      <div>
        <p className="eyebrow">{skipPhone ? "Last step" : `Step ${step} of 2`}</p>
        <h2 className="mt-1 text-3xl font-extrabold">{step === 1 ? "Add your mobile number" : "Tell us about you"}</h2>
      </div>

      {p.via === "google" && (
        <div className="flex items-center gap-3 rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-200">
          {p.avatarUrl ? (
            <img src={p.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full" />
          ) : (
            <Avatar name={p.name ?? p.email ?? "?"} size="sm" />
          )}
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-bold">{p.name ?? "Google account"}</span>
            <span className="block truncate text-xs text-stone-500">{p.email}</span>
          </span>
          <GoogleIcon className="h-5 w-5 shrink-0" />
        </div>
      )}

      {skipPhone ? (
        <SignupForm name={p.name} email={p.email} askPhone defaultRole={defaultRole} />
      ) : step === 1 ? (
        <div className="space-y-3">
          <p className="text-sm text-stone-600">Every Camper India account needs a mobile number. We&apos;ll send a code on WhatsApp to confirm it&apos;s yours.</p>
          <PhoneCodeForm purpose="signup" submitLabel="Verify number" />
        </div>
      ) : (
        <div className="space-y-6">
          <form action={changeSignupPhone} className="flex items-center gap-3 rounded-2xl bg-forest-50 p-3 ring-1 ring-forest-100">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-forest-600" />
            <span className="flex-1 text-sm"><span className="font-bold">{formatPhone(p.phone!)}</span> <span className="text-stone-500">verified</span></span>
            <button className="cursor-pointer text-sm font-semibold text-stone-600 hover:text-stone-900">Change</button>
          </form>
          <SignupForm name={p.name} email={p.email} defaultRole={defaultRole} />
        </div>
      )}
    </AuthShell>
  );
}
