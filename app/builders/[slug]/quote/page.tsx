import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { ArrowLeft, ArrowRight, MapPin, MessageSquareQuote, Send } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getBuilderBySlug } from "@/lib/builder-queries";
import { BASE_VEHICLES, BUDGETS, BUILDER_SERVICES, TIMELINES, lakh, priceRange } from "@/lib/builders";
import { formatPhone } from "@/lib/phone";
import { requestQuote } from "@/app/builder-actions";
import { ActionForm, FormError, SubmitButton } from "@/app/components/forms";
import { listVans } from "@/lib/queries";
import { VEHICLE_LABEL } from "@/lib/builders";

export const dynamic = "force-dynamic";
export const metadata = { title: "Get a quote · Camper India" };

export default async function QuotePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ van?: string }> }) {
  const { slug } = await params;
  const user = await requireUser(undefined, `/builders/${slug}/quote`);
  const b = await getBuilderBySlug(slug);
  if (!b || b.hiddenAt) notFound();
  // Unclaimed pages have nobody to answer yet.
  if (b.ownerId === user.id || !b.ownerId) redirect(`/builders/${slug}`);
  const { van: vanParam } = await searchParams;
  // One open request per builder (requestQuote enforces it too): say so before they fill the form in.
  const open = await db.query.quoteRequests.findFirst({
    where: and(eq(schema.quoteRequests.builderId, b.id), eq(schema.quoteRequests.requesterId, user.id), inArray(schema.quoteRequests.status, ["new", "quoted"])),
    columns: { id: true },
  });
  const like = vanParam ? (await listVans({ builderId: b.id })).find((v) => v.id === Number(vanParam)) : undefined;
  const cover = b.coverUrl ?? b.media[0]?.url;
  const phone = user.phone ?? user.unverifiedPhone;
  const price = priceRange(b.priceFrom, b.priceTo);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/builders/${b.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> Back to {b.name}
      </Link>

      <div className="flex items-center gap-4">
        {cover && <img src={cover} alt="" className="h-20 w-24 shrink-0 rounded-2xl object-cover shadow-sm" />}
        <div>
          <p className="eyebrow">Free quote</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Your van, by {b.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-stone-500">
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {b.city}</span>
            {price && <span>Typical builds {price}</span>}
          </p>
        </div>
      </div>

      {open ? (
        <div className="card flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <MessageSquareQuote className="h-8 w-8 shrink-0 text-brand-500" />
          <p className="flex-1 text-stone-700">You already have an open quote request with <b>{b.name}</b>. Carry on the conversation there, or close it to start a new one.</p>
          <Link href={`/quotes/${open.id}`} className="btn">Open the conversation <ArrowRight className="h-4 w-4" /></Link>
        </div>
      ) : (
      <ActionForm action={requestQuote} className="card space-y-7">
        <input type="hidden" name="slug" value={b.slug} />
        {like && (
          <div className="flex items-center gap-3 rounded-2xl bg-brand-50 p-3 ring-1 ring-brand-100">
            <input type="hidden" name="van_id" value={like.id} />
            {like.cover && <img src={like.cover} alt="" className="h-14 w-20 shrink-0 rounded-xl object-cover" />}
            <p className="text-sm"><span className="block text-xs font-bold tracking-wide text-brand-700 uppercase">I want one like</span><span className="font-bold">{like.title}</span></p>
          </div>
        )}

        <fieldset className="space-y-3">
          <legend className="font-display text-lg font-bold">What should they build on?</legend>
          <select name="base_vehicle" required defaultValue={like ? guessVehicle(`${like.make} ${like.model} ${like.type}`) : ""} className="input">
            <option value="" disabled>Choose a base vehicle</option>
            {BASE_VEHICLES.map((v) => (
              <option key={v.key} value={v.key}>{v.label}{b.baseVehicles.includes(v.key) ? " ✓" : ""}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            {([["yes", "I already have it"], ["no", "I need help buying one"]] as const).map(([v, t], i) => (
              <label key={v} className="cursor-pointer rounded-2xl p-3 text-sm font-semibold ring-1 ring-stone-200 transition hover:ring-stone-400 has-[:checked]:bg-brand-50 has-[:checked]:ring-2 has-[:checked]:ring-brand-500">
                <input type="radio" name="owns_vehicle" value={v} defaultChecked={i === 0} className="sr-only" /> {t}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-display text-lg font-bold">What do you need?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {BUILDER_SERVICES.map((s) => (
              <label key={s.key} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm ring-1 ring-stone-200 transition hover:ring-stone-400 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-400">
                <input type="checkbox" name="services" value={s.key} defaultChecked={s.key === "full_build" && b.services.includes("full_build")} className="h-4 w-4 accent-brand-600" />
                <span className={b.services.includes(s.key) ? "font-semibold" : "text-stone-500"}>{s.label}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-stone-500">In bold: what {b.name} usually does.</p>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="label">Sleeps</span>
            <select name="sleeps" defaultValue="2" className="input">
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} {n === 1 ? "person" : "people"}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">Budget up to</span>
            <select name="budget" defaultValue="" className="input">
              <option value="">Not sure yet</option>
              {BUDGETS.map((n) => <option key={n} value={n}>{lakh(n)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">Your city</span>
            <input name="city" defaultValue={user.city ?? ""} placeholder="e.g. Pune" className="input" />
          </label>
        </div>

        <fieldset className="space-y-2">
          <legend className="label">When do you want it?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TIMELINES.map((t) => (
              <label key={t.key} className="cursor-pointer rounded-xl p-3 text-center text-sm font-semibold ring-1 ring-stone-200 transition hover:ring-stone-400 has-[:checked]:bg-brand-50 has-[:checked]:ring-2 has-[:checked]:ring-brand-500">
                <input type="radio" name="timeline" value={t.key} defaultChecked={t.key === "3m"} className="sr-only" /> {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block">
          <span className="label">Tell them about your dream van</span>
          <textarea
            name="details"
            required
            minLength={20}
            rows={6}
            className="input"
            placeholder="Two of us plus a dog, mostly Himalayan trips in winter. We'd like a fixed bed, a small kitchen with a fridge, a diesel heater and enough solar to work remotely for a week."
          />
        </label>

        <label className="block">
          <span className="label">Mobile number for the builder</span>
          <input name="phone" type="tel" inputMode="tel" defaultValue={phone ? formatPhone(phone) : ""} placeholder="98765 43210" className="input" />
          <span className="mt-1 block text-xs text-stone-500">Shared only with {b.name}, so they can call you about the quote.</span>
        </label>

        <FormError />

        <SubmitButton className="btn w-full py-3.5 text-base" pendingText="Sending your request…"><Send className="h-5 w-5" /> Send quote request</SubmitButton>
        <p className="text-center text-xs text-stone-500">Free and no obligation. You&apos;ll chat with {b.name} on Camper India.</p>
      </ActionForm>
      )}
    </div>
  );
}

/** Pre-pick the base vehicle from the van they liked, e.g. "Force Traveller" → force_traveller. */
function guessVehicle(s: string): string {
  const t = s.toLowerCase();
  const hit = Object.entries(VEHICLE_LABEL).find(([k, label]) => k !== "other" && label.toLowerCase().split(/[ /(,]+/).slice(0, 2).every((w) => t.includes(w)));
  if (hit) return hit[0];
  if (/d-max|hilux|scorpio|pickup|yodha/.test(t)) return "pickup";
  if (t.includes("motorhome") || t.includes("eicher")) return "truck";
  if (t.includes("thar") || t.includes("4x4")) return "suv";
  return "";
}
