import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BadgeCheck, Check, Clock, KeyRound, LogIn, Mail, MessageCircle, Phone, ShieldCheck, UserRoundCog } from "lucide-react";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { currentSession } from "@/lib/auth/session";
import { builderOf } from "@/lib/builder-queries";
import { claimOptions, pendingClaimOf } from "@/lib/claims";
import { maskPhone } from "@/lib/phone";
import { whatsappMode } from "@/lib/auth/config";
import { ActionForm, FormError, SubmitButton } from "@/app/components/forms";
import { claimByMatch, requestClaimReview, sendClaimCode, switchAccountToClaim, verifyClaimCode } from "@/app/claim-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Claim your page · Camper India" };

/** contact@motorhome.co.in → c•••••@motorhome.co.in */
const maskEmail = (e: string) => e.replace(/^(.)[^@]*/, "$1•••••");

const PERKS = [
  "Edit your details, add photos of your work and your own description",
  "Add your vans, for rent or to show off your builds",
  "Get quote requests and bookings from travellers, free for your first year",
  "A verified badge once we've checked it's you",
];

export default async function ClaimPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await db.query.builders.findFirst({ where: eq(schema.builders.slug, slug) });
  if (!b || b.hiddenAt) notFound();
  const session = await currentSession();
  const user = session?.user ?? null;
  if (user && b.ownerId === user.id) redirect(`/builders/${slug}`);

  const back = (
    <Link href={`/builders/${b.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
      <ArrowLeft className="h-4 w-4" /> Back to {b.name}
    </Link>
  );

  if (b.ownerId)
    return (
      <div className="mx-auto max-w-xl space-y-6">
        {back}
        <div className="card space-y-3">
          <h1 className="text-2xl font-extrabold">This page has already been claimed</h1>
          <p className="text-stone-600">If you run {b.name} and didn&apos;t claim it, tell us and we&apos;ll sort it out.</p>
          <Link href={`/builders/${b.slug}/report`} className="btn-outline">Tell the Camper India team</Link>
        </div>
      </div>
    );

  const hints = [b.contactEmail && `sign in with Google as ${maskEmail(b.contactEmail)}`, b.phone && whatsappMode() !== "off" && `get a code on the business WhatsApp, ${maskPhone(b.phone)}`].filter(Boolean);
  const can = user ? claimOptions(b, user, session?.googleEmail ?? null) : null;
  const [other, pending] = user ? await Promise.all([builderOf(user.id), pendingClaimOf(b.id, user.id)]) : [null, null];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {back}
      <header className="space-y-2">
        <p className="eyebrow">Free for businesses</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Claim {b.name}</h1>
        <p className="text-stone-600">
          We started this page from public details so travellers can find you. Claim it to take it over: it&apos;s free, and it only takes a minute.
        </p>
      </header>

      <ul className="grid gap-2 sm:grid-cols-2">
        {PERKS.map((p) => (
          <li key={p} className="flex gap-2 rounded-2xl bg-white p-3 text-sm text-stone-700 ring-1 ring-stone-900/[0.06]"><Check className="h-4 w-4 shrink-0 text-forest-600" /> {p}</li>
        ))}
      </ul>

      {!user ? (
        <div className="card space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold"><ShieldCheck className="h-5 w-5 text-brand-500" /> First, sign in</h2>
          <p className="text-sm text-stone-600">
            We check that you run {b.name} before handing it over.
            {hints.length > 0 && <> It&apos;s instant with the business&apos;s own contact: <b>{hints.join(", or ")}</b>.</>}
            {" "}Otherwise, sign in with any account and we&apos;ll check by hand.
          </p>
          <Link href={`/api/auth/next?to=${encodeURIComponent(`/builders/${b.slug}/claim`)}`} className="btn w-full py-3"><LogIn className="h-5 w-5" /> Sign in to claim</Link>
        </div>
      ) : other ? (
        <div className="card space-y-3">
          <h2 className="text-xl font-bold">Your account already manages {other.name}</h2>
          <p className="text-sm text-stone-600">Each account can manage one business page. Sign in with another account to claim {b.name}.</p>
          <form action={switchAccountToClaim}>
            <input type="hidden" name="slug" value={b.slug} />
            <SubmitButton className="btn-outline" pendingText="Signing out…"><UserRoundCog className="h-4 w-4" /> Use another account</SubmitButton>
          </form>
        </div>
      ) : pending ? (
        <div className="card flex gap-3">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
          <div>
            <h2 className="text-xl font-bold">We&apos;re checking your request</h2>
            <p className="mt-1 text-sm text-stone-600">You asked to claim {b.name}. We usually confirm within a day, and then the page is yours to edit.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {(can!.email || can!.phone) && (
            <ActionForm action={claimByMatch} className="card space-y-3 ring-2 ring-forest-600/40">
              <input type="hidden" name="slug" value={b.slug} />
              <h2 className="flex items-center gap-2 text-xl font-bold"><BadgeCheck className="h-5 w-5 text-forest-600" /> You can claim it right now</h2>
              <p className="text-sm text-stone-600">
                {can!.email ? "You signed in with the email this business lists publicly" : "Your verified number is the one this business lists publicly"}, so we know it&apos;s you.
              </p>
              <FormError />
              <SubmitButton className="btn w-full py-3" pendingText="Claiming…">Claim {b.name}</SubmitButton>
            </ActionForm>
          )}

          {!can!.email && !can!.phone && can!.otp && b.phone && (
            <div className="card space-y-4">
              <h2 className="flex items-center gap-2 text-xl font-bold"><MessageCircle className="h-5 w-5 text-forest-600" /> Get a code on the business WhatsApp</h2>
              <p className="text-sm text-stone-600">We&apos;ll send a 6-digit code to <b>{maskPhone(b.phone)}</b>, the number this business lists publicly.</p>
              <ActionForm action={sendClaimCode}>
                <input type="hidden" name="slug" value={b.slug} />
                <SubmitButton className="btn-outline" pendingText="Sending…"><Phone className="h-4 w-4" /> Send the code</SubmitButton>
              </ActionForm>
              <ActionForm action={verifyClaimCode} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="slug" value={b.slug} />
                <label className="min-w-40 flex-1">
                  <span className="label">Code</span>
                  <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" className="input tracking-[0.3em]" required />
                </label>
                <SubmitButton className="btn" pendingText="Checking…"><KeyRound className="h-4 w-4" /> Claim</SubmitButton>
                <div className="basis-full"><FormError /></div>
              </ActionForm>
            </div>
          )}

          {!can!.email && !can!.phone && b.contactEmail && (
            <div className="card flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm text-stone-600">
                <Mail className="h-4 w-4 shrink-0 text-brand-500" />
                <span>Claim instantly by signing in with Google as <b>{maskEmail(b.contactEmail)}</b>.</span>
              </p>
              <form action={switchAccountToClaim}>
                <input type="hidden" name="slug" value={b.slug} />
                <SubmitButton className="btn-outline py-2" pendingText="Signing out…"><UserRoundCog className="h-4 w-4" /> Switch account</SubmitButton>
              </form>
            </div>
          )}

          {!can!.email && !can!.phone && (
            <ActionForm action={requestClaimReview} className="card space-y-4">
              <input type="hidden" name="slug" value={b.slug} />
              <div>
                <h2 className="text-xl font-bold">{can!.otp || b.contactEmail ? "Or ask us to check" : "Ask us to check it's you"}</h2>
                <p className="mt-1 text-sm text-stone-600">Tell us who you are and we&apos;ll confirm, usually within a day, by calling or messaging the business.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label><span className="label">Your name</span><input name="name" defaultValue={user.name} required maxLength={80} className="input" /></label>
                <label><span className="label">Your role</span><input name="role" maxLength={80} placeholder="Founder, manager…" className="input" /></label>
              </div>
              <label className="block">
                <span className="label">Phone or email we can reach you on</span>
                <input name="contact" required maxLength={120} defaultValue={user.phone ?? user.unverifiedPhone ?? user.email ?? ""} className="input" />
              </label>
              <label className="block">
                <span className="label">Anything that helps us check (optional)</span>
                <textarea name="note" rows={3} maxLength={1000} className="input" placeholder="E.g. message us from your business Instagram, or tell us your GST number." />
              </label>
              <FormError />
              <SubmitButton className="btn" pendingText="Sending…">Send my request</SubmitButton>
            </ActionForm>
          )}
        </div>
      )}

      <p className="text-center text-sm text-stone-500">
        Not your business, or want something changed or removed?{" "}
        <Link href={`/builders/${b.slug}/report`} className="font-semibold text-brand-600 hover:underline">Tell us</Link>
      </p>
    </div>
  );
}
