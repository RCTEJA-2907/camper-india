import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db, schema } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { ActionForm, FormError, SubmitButton } from "@/app/components/forms";
import { requestRemoval } from "@/app/claim-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Change or remove a page · Camper India", robots: { index: false } };

export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await db.query.builders.findFirst({ where: eq(schema.builders.slug, slug) });
  if (!b || b.hiddenAt) notFound();
  const user = await currentUser();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link href={`/builders/${b.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> Back to {b.name}
      </Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold">Change or remove this page</h1>
        <p className="text-stone-600">
          {b.ownerId
            ? `Tell us what's wrong with ${b.name}'s page and the Camper India team will look into it.`
            : `We made ${b.name}'s page from public details. If something's wrong, or you'd rather not be listed, tell us and we'll fix or remove it, usually within a day.`}
        </p>
        {!b.ownerId && (
          <p className="text-sm text-stone-600">
            Run this business? You can also <Link href={`/builders/${b.slug}/claim`} className="font-semibold text-brand-600 hover:underline">claim the page</Link> and edit it yourself.
          </p>
        )}
      </header>
      <ActionForm action={requestRemoval} className="card space-y-4">
        <input type="hidden" name="slug" value={b.slug} />
        <fieldset className="space-y-2">
          <legend className="label">What would you like?</legend>
          <label className="flex items-center gap-2 text-sm"><input type="radio" name="what" value="remove" defaultChecked className="accent-brand-600" /> Remove this page</label>
          <label className="flex items-center gap-2 text-sm"><input type="radio" name="what" value="fix" className="accent-brand-600" /> Correct something on it</label>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="label">Your name</span><input name="name" required maxLength={80} defaultValue={user?.name ?? ""} className="input" /></label>
          <label><span className="label">Your role</span><input name="role" maxLength={80} placeholder="Owner, manager…" className="input" /></label>
        </div>
        <label className="block">
          <span className="label">Phone or email we can reach you on</span>
          <input name="contact" required maxLength={120} defaultValue={user?.phone ?? user?.email ?? ""} className="input" />
        </label>
        <label className="block">
          <span className="label">Details</span>
          <textarea name="note" rows={3} maxLength={1000} className="input" placeholder="What should change?" />
        </label>
        <FormError />
        <SubmitButton className="btn" pendingText="Sending…">Send</SubmitButton>
      </ActionForm>
    </div>
  );
}
