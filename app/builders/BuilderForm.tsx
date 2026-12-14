import { Camera, Save } from "lucide-react";
import type { Builder, BuilderMedia } from "@/lib/types";
import { sourceUrl, type SourceEmbedT } from "@/app/components/SourceEmbed";
import { BASE_VEHICLES, BUILDER_SERVICES } from "@/lib/builders";
import { formatPhone } from "@/lib/phone";
import { saveBuilder } from "@/app/builder-actions";
import { ActionForm, FormError, SubmitButton } from "@/app/components/forms";

/** Workshop profile: used to join (/builders/join) and to edit (/workshop/profile). */
export function BuilderForm({ b, media = [], embeds = [], phone, city }: { b?: Builder | null; media?: BuilderMedia[]; embeds?: SourceEmbedT[]; phone?: string | null; city?: string | null }) {
  const p = b?.phone ?? phone;
  return (
    <ActionForm action={saveBuilder} className="space-y-8">
      <section className="card space-y-4">
        <h2 className="section-title">Your workshop</h2>
        <label className="block">
          <span className="label">Workshop or brand name</span>
          <input name="name" required minLength={2} maxLength={80} defaultValue={b?.name} placeholder="e.g. Ghats & Gears Vans" className="input" />
        </label>
        <label className="block">
          <span className="label">One line about what you do</span>
          <input name="tagline" maxLength={120} defaultValue={b?.tagline} placeholder="Off-grid Force Traveller builds for the Himalaya" className="input" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">City</span><input name="city" required defaultValue={b?.city ?? city ?? ""} placeholder="e.g. Pune" className="input" /></label>
          <label className="block"><span className="label">State</span><input name="state" defaultValue={b?.state} placeholder="e.g. Maharashtra" className="input" /></label>
        </div>
        <label className="block">
          <span className="label">WhatsApp number for customers</span>
          <input name="phone" type="tel" inputMode="tel" defaultValue={p ? formatPhone(p) : ""} placeholder="98765 43210" className="input" />
          <span className="mt-1 block text-xs text-stone-500">Shown to a customer only after they accept your quote.</span>
        </label>
        <label className="block">
          <span className="label">About your workshop</span>
          <textarea name="about" rows={6} maxLength={6000} defaultValue={b?.about} className="input" placeholder="How you started, how a build works with you (design, deposit, milestones), what's included, warranty, where customers pick up..." />
        </label>
      </section>

      <section className="card space-y-4">
        <h2 className="section-title">What you build</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {BUILDER_SERVICES.map((s) => (
            <label key={s.key} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm ring-1 ring-stone-200 transition hover:ring-stone-400 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-400">
              <input type="checkbox" name="services" value={s.key} defaultChecked={b ? b.services.includes(s.key) : s.key === "full_build"} className="h-4 w-4 accent-brand-600" /> {s.label}
            </label>
          ))}
        </div>
        <p className="label pt-2">Vehicles you work on</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {BASE_VEHICLES.filter((v) => v.key !== "other").map((v) => (
            <label key={v.key} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm ring-1 ring-stone-200 transition hover:ring-stone-400 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-400">
              <input type="checkbox" name="vehicles" value={v.key} defaultChecked={b?.baseVehicles.includes(v.key)} className="h-4 w-4 accent-brand-600" /> {v.label}
            </label>
          ))}
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="section-title">Prices and experience</h2>
        <p className="-mt-2 text-sm text-stone-500">Rough numbers are fine. A price range gets you far more quote requests than &ldquo;ask for price&rdquo;.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Full builds from (₹)</span><input name="price_from" inputMode="numeric" defaultValue={b?.priceFrom ?? ""} placeholder="450000" className="input" /></label>
          <label className="block"><span className="label">Up to (₹)</span><input name="price_to" inputMode="numeric" defaultValue={b?.priceTo ?? ""} placeholder="1800000" className="input" /></label>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block"><span className="label">Weeks per build</span><input name="lead_weeks" type="number" min={1} max={104} defaultValue={b?.leadWeeks ?? ""} placeholder="8" className="input" /></label>
          <label className="block"><span className="label">Vans built so far</span><input name="builds_done" type="number" min={1} defaultValue={b?.buildsDone ?? ""} placeholder="25" className="input" /></label>
          <label className="block"><span className="label">Building since</span><input name="since" type="number" min={1950} max={new Date().getFullYear()} defaultValue={b?.since ?? ""} placeholder="2019" className="input" /></label>
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="section-title">Show your builds</h2>
        {media.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-3">
            {media.map((m, i) => (
              <li key={m.id} className="overflow-hidden rounded-2xl ring-1 ring-stone-200">
                <img src={m.url} alt="" className="aspect-[4/3] w-full object-cover" />
                <div className="space-y-2 p-2.5">
                  <input name={`caption_${m.id}`} defaultValue={m.caption} maxLength={80} placeholder="Caption" className="input py-1.5 text-xs" />
                  <div className="flex justify-between text-xs font-semibold text-stone-600">
                    <label className="flex cursor-pointer items-center gap-1.5"><input type="radio" name="cover" value={m.id} defaultChecked={i === 0} className="accent-brand-600" /> Cover</label>
                    <label className="flex cursor-pointer items-center gap-1.5 text-rose-600"><input type="checkbox" name="remove" value={m.id} className="accent-rose-600" /> Remove</label>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/40">
          <Camera className="h-8 w-8 text-brand-500" />
          <span className="font-bold">{media.length ? "Add more photos" : "Add photos of vans you've built"}</span>
          <span className="text-xs text-stone-500">Outside, inside, kitchen, bed, electricals. Up to 24 photos, 15 MB each.</span>
          <input type="file" name="photos" accept="image/*" multiple className="mt-2 max-w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-ink-900 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white" />
        </label>
        {embeds.length > 0 && (
          <div className="space-y-2">
            <p className="label">From your YouTube and Instagram</p>
            <p className="text-xs text-stone-500">We added these posts of yours to your page, embedded from your own accounts. Tick any you don&apos;t want shown.</p>
            <ul className="divide-y divide-stone-100 rounded-2xl ring-1 ring-stone-200">
              {embeds.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <a href={sourceUrl(e)} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate hover:text-brand-600 hover:underline">
                    {e.kind === "youtube" ? "YouTube" : "Instagram"}: {e.title || e.ref}
                  </a>
                  <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-600"><input type="checkbox" name="remove_embed" value={e.id} className="accent-rose-600" /> Remove</label>
                </li>
              ))}
            </ul>
          </div>
        )}
        <label className="block">
          <span className="label">YouTube build tours (one link per line)</span>
          <textarea name="videos" rows={2} defaultValue={b?.videoIds.map((id) => `https://youtu.be/${id}`).join("\n")} placeholder="https://youtu.be/..." className="input" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Instagram</span><input name="instagram" defaultValue={b?.instagram ? `@${b.instagram}` : ""} placeholder="@yourworkshop" className="input" /></label>
          <label className="block"><span className="label">Website</span><input name="website" defaultValue={b?.website ?? ""} placeholder="yourworkshop.in" className="input" /></label>
        </div>
      </section>

      <FormError />
      <SubmitButton className="btn w-full py-3.5 text-base" pendingText={b ? "Saving your workshop…" : "Publishing your workshop…"}>
        <Save className="h-5 w-5" /> {b ? "Save changes" : "Publish my workshop"}
      </SubmitButton>
    </ActionForm>
  );
}
