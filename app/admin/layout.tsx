import { ShieldCheck } from "lucide-react";
import { adminGate } from "@/lib/admin";
import { AdminNav } from "./AdminNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Camper India", robots: { index: false, follow: false } };

// The shell only. Every page and action under /admin checks access on its own (requireAdminPage /
// requireAdmin), because a layout isn't re-run on every navigation and doesn't guard server actions.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const g = await adminGate();
  if (!g.ok) return children; // /admin/login, or a page that's about to redirect or 404
  return (
    <div className="grid gap-6 lg:grid-cols-[200px_1fr] lg:gap-10">
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-brand-600 uppercase">
          <ShieldCheck className="h-4 w-4" /> Admin
        </p>
        <AdminNav />
        <p className="hidden truncate text-xs text-stone-400 lg:block" title={g.email}>Signed in as {g.email}</p>
      </aside>
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
