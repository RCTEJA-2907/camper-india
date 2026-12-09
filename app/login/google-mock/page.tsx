import { redirect } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { googleMode } from "@/lib/auth/config";
import { googleMockSignIn } from "../actions";
import { GoogleIcon } from "../BrandIcons";
import { SubmitButton } from "@/app/components/forms";

export const dynamic = "force-dynamic";

// Stands in for Google's account picker while GOOGLE_CLIENT_ID isn't set (development only).
export default function GoogleMock() {
  if (googleMode() !== "mock") redirect("/login");
  return (
    <div className="mx-auto max-w-md space-y-6 rounded-3xl bg-white p-8 shadow-[0_30px_60px_-30px_rgba(28,25,23,0.4)] ring-1 ring-stone-900/[0.06]">
      <div className="flex items-center gap-3">
        <GoogleIcon className="h-8 w-8" />
        <div>
          <h1 className="text-xl font-extrabold">Sign in with Google</h1>
          <p className="flex items-center gap-1 text-xs font-semibold text-amber-700"><FlaskConical className="h-3.5 w-3.5" /> Simulated: no Google keys in .env</p>
        </div>
      </div>
      <form action={googleMockSignIn} className="space-y-3">
        <label className="block"><span className="label">Name</span><input name="name" defaultValue="Kabir Shah" className="input" /></label>
        <label className="block"><span className="label">Google email</span><input name="email" type="email" required defaultValue="kabir@gmail.com" className="input" /></label>
        <SubmitButton className="btn w-full py-3" pendingText="Signing in…">Continue as this Google user</SubmitButton>
      </form>
      <p className="text-xs text-stone-500">Use a demo account&apos;s email (e.g. arjun@example.com) to see an existing account get linked.</p>
    </div>
  );
}
