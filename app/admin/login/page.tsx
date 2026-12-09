import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { adminGate } from "@/lib/admin";
import { googleMode } from "@/lib/auth/config";
import { GoogleIcon } from "@/app/login/BrandIcons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin sign-in · Camper India", robots: { index: false, follow: false } };

// The admin area only accepts Google sign-in with an address on the admin list (ADMIN_EMAILS).
export default async function AdminLogin() {
  const g = await adminGate();
  if (g.ok) redirect("/admin");
  const google = googleMode();
  return (
    <div className="mx-auto max-w-md py-10">
      <div className="card space-y-5 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink-900 text-white"><ShieldCheck className="h-7 w-7" /></span>
        <div>
          <p className="eyebrow">Camper India team</p>
          <h1 className="mt-1 text-2xl font-extrabold">Admin sign-in</h1>
          <p className="mt-2 text-sm text-stone-500">
            {g.reason === "not_google"
              ? "You're signed in with your phone. The admin area needs a fresh Google sign-in with your admin Gmail."
              : g.reason === "not_admin"
                ? "This account isn't an admin. Sign in with the admin Gmail to continue."
                : "Sign in with the Google account on the admin list."}
          </p>
        </div>
        {google === "off" ? (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">Google sign-in isn&apos;t set up on this server (GOOGLE_CLIENT_ID).</p>
        ) : (
          <a href="/api/auth/google?next=/admin" className="btn-outline w-full gap-3 py-3 text-base">
            <GoogleIcon /> Continue with Google
          </a>
        )}
      </div>
    </div>
  );
}
