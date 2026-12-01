"use client";

import { useState } from "react";
import { createVan } from "@/app/actions";
import { FACILITIES, FACILITY_GROUPS, VAN_TYPES } from "@/lib/facilities";
import { inr, suggestPricing, type PricingSuggestion } from "@/lib/pricing";
import type { ListingDraft } from "@/lib/ai-listing";
import type { VanType } from "@/lib/types";
import { ImagePlus, Lightbulb, Sparkles } from "lucide-react";
import { FacilityIcon } from "@/app/components/FacilityIcon";

type Fields = {
  title: string; description: string; city: string; state: string; type: VanType;
  make: string; model: string; year: string; fuel: string; transmission: string;
  seats: string; sleeps: string; length_m: string; mileage_kmpl: string; rules: string;
  price_per_day: string; km_per_day: string; extra_km_rate: string; deposit: string; min_days: string;
};

const EMPTY: Fields = {
  title: "", description: "", city: "", state: "", type: "campervan", make: "", model: "", year: "",
  fuel: "diesel", transmission: "manual", seats: "4", sleeps: "2", length_m: "", mileage_kmpl: "", rules: "",
  price_per_day: "", km_per_day: "250", extra_km_rate: "12", deposit: "", min_days: "1",
};

export function VanForm() {
  const [f, setF] = useState<Fields>(EMPTY);
  const [facilities, setFacilities] = useState<Set<string>>(new Set());
  const [videoUrl, setVideoUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [suggestion, setSuggestion] = useState<PricingSuggestion | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function autofill() {
    setAiBusy(true);
    setAiError("");
    try {
      const res = await fetch("/api/ai/autofill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: videoUrl, caption }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Auto-fill failed");
      const dr = d as ListingDraft;
      setDraft(dr);
      setF((p) => ({
        ...p,
        title: dr.title ?? p.title,
        description: dr.description ?? p.description,
        type: dr.type ?? p.type,
        make: dr.make ?? p.make,
        model: dr.model ?? p.model,
        year: dr.year ? String(dr.year) : p.year,
        sleeps: dr.sleeps ? String(dr.sleeps) : p.sleeps,
        seats: dr.seats ? String(dr.seats) : p.seats,
        fuel: dr.fuel ?? p.fuel,
        transmission: dr.transmission ?? p.transmission,
      }));
      setFacilities((prev) => new Set([...prev, ...dr.facilities]));
    } catch (e) {
      setAiError((e as Error).message);
    } finally {
      setAiBusy(false);
    }
  }

  function suggest() {
    const s = suggestPricing({
      type: f.type,
      sleeps: Number(f.sleeps) || 2,
      year: Number(f.year) || null,
      transmission: f.transmission,
      facilities: [...facilities],
    });
    setSuggestion(s);
    setF((p) => ({
      ...p,
      price_per_day: String(s.pricePerDay),
      km_per_day: String(s.kmPerDay),
      extra_km_rate: String(s.extraKmRate),
      deposit: String(s.deposit),
    }));
  }

  const toggle = (k: string) =>
    setFacilities((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k); else n.add(k);
      return n;
    });

  return (
    <form action={createVan} onSubmit={() => setSubmitting(true)} className="space-y-6">
      {/* 1. Video auto-fill */}
      <section className="bg-night relative space-y-3 overflow-hidden rounded-3xl p-6 text-white sm:p-8">
        <Sparkles className="absolute -top-4 -right-4 h-32 w-32 text-white/5" />
        <h2 className="section-title flex items-center gap-2"><Sparkles className="h-5 w-5 text-brand-300" /> Auto-fill from a video</h2>
        <p className="text-sm text-white/70">Paste your van tour and we draft the listing for you.</p>
        <input
          name="source_video_url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=…  or  https://www.instagram.com/reel/…" className="input"
        />
        <textarea
          value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} className="input"
          placeholder="Optional: paste the video description or caption (e.g. “4 berth Force Traveller, 2023, solar, fridge, toilet, shower…”)"
        />
        <div className="flex items-center gap-3">
          <button type="button" onClick={autofill} disabled={!videoUrl || aiBusy} className="btn">
            {aiBusy ? "Reading video…" : "Auto-fill listing"}
          </button>
          {aiError && <span className="text-sm font-medium text-rose-300">{aiError}</span>}
        </div>
        {draft && (
          <div className="space-y-2 rounded-2xl bg-white p-4 text-sm text-stone-900">
            {draft.embedUrl && (
              <iframe src={draft.embedUrl} className="aspect-video w-full max-w-md rounded-lg bg-black" allowFullScreen />
            )}
            <ul className="list-disc pl-5 text-stone-600">{draft.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            <input type="hidden" name="ai_draft" value={JSON.stringify(draft)} />
          </div>
        )}
        <p className="text-xs text-white/50">
          The video is also shown on your listing. This version reads the title and caption; full video understanding is coming.
        </p>
      </section>

      {/* 2. Basics */}
      <section className="card grid gap-4 sm:grid-cols-2">
        <Step n={1} title="Basics" className="sm:col-span-2" />
        <Field label="Listing title" className="sm:col-span-2"><input name="title" value={f.title} onChange={set("title")} required className="input" placeholder="e.g. Himalayan Wanderer: 4-berth Force Traveller" /></Field>
        <Field label="Description" className="sm:col-span-2"><textarea name="description" value={f.description} onChange={set("description")} rows={4} className="input" /></Field>
        <Field label="Pick-up city"><input name="city" value={f.city} onChange={set("city")} required className="input" /></Field>
        <Field label="State"><input name="state" value={f.state} onChange={set("state")} className="input" /></Field>
      </section>

      {/* 3. Specs */}
      <section className="card grid gap-4 sm:grid-cols-3">
        <Step n={2} title="Vehicle specs" className="sm:col-span-3" />
        <Field label="Type">
          <select name="type" value={f.type} onChange={set("type")} className="input">
            {VAN_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Make"><input name="make" value={f.make} onChange={set("make")} className="input" placeholder="Force" /></Field>
        <Field label="Model"><input name="model" value={f.model} onChange={set("model")} className="input" placeholder="Traveller" /></Field>
        <Field label="Year"><input name="year" type="number" value={f.year} onChange={set("year")} className="input" /></Field>
        <Field label="Fuel">
          <select name="fuel" value={f.fuel} onChange={set("fuel")} className="input">
            {["diesel", "petrol", "cng", "electric"].map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Transmission">
          <select name="transmission" value={f.transmission} onChange={set("transmission")} className="input">
            <option>manual</option><option>automatic</option>
          </select>
        </Field>
        <Field label="Seats while driving"><input name="seats" type="number" min={1} value={f.seats} onChange={set("seats")} className="input" /></Field>
        <Field label="Sleeps"><input name="sleeps" type="number" min={1} value={f.sleeps} onChange={set("sleeps")} className="input" /></Field>
        <Field label="Length (m)"><input name="length_m" type="number" step="0.1" value={f.length_m} onChange={set("length_m")} className="input" /></Field>
        <Field label="Mileage (km/l)"><input name="mileage_kmpl" type="number" step="0.1" value={f.mileage_kmpl} onChange={set("mileage_kmpl")} className="input" /></Field>
      </section>

      {/* 4. Facilities */}
      <section className="card space-y-4">
        <Step n={3} title="Facilities" />
        {FACILITY_GROUPS.map((g) => (
          <div key={g}>
            <p className="label">{g}</p>
            <div className="flex flex-wrap gap-2">
              {FACILITIES.filter((x) => x.group === g).map((x) => (
                <label key={x.key} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${facilities.has(x.key) ? "bg-ink-900 text-white" : "bg-white ring-1 ring-stone-300 hover:ring-stone-900"}`}>
                  <input type="checkbox" name="facilities" value={x.key} checked={facilities.has(x.key)} onChange={() => toggle(x.key)} className="sr-only" />
                  <FacilityIcon k={x.key} className="h-4 w-4" />{x.label}
                </label>
              ))}
            </div>
          </div>
        ))}
        <Field label="House rules"><textarea name="rules" value={f.rules} onChange={set("rules")} rows={2} className="input" placeholder="No smoking inside. Pets on request." /></Field>
      </section>

      {/* 5. Photos & videos */}
      <section className="card space-y-2">
        <Step n={4} title="Photos & videos" />
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/40">
          <ImagePlus className="h-8 w-8 text-brand-500" />
          <span className="text-sm font-semibold">Choose photos and videos</span>
          <input name="media" type="file" multiple accept="image/*,video/*" className="block max-w-full text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-sm file:font-bold file:text-white" />
        </label>
        <p className="text-xs text-stone-500">The first photo is the cover. Short walkaround videos (MP4) work well.</p>
      </section>

      {/* 6. Pricing */}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Step n={5} title="Pricing" />
          <button type="button" onClick={suggest} className="btn-outline"><Lightbulb className="h-4 w-4 text-amber-500" /> Suggest a price</button>
        </div>
        {suggestion && (
          <div className="rounded-2xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
            <p className="font-semibold">Suggested {inr(suggestion.pricePerDay)}/day with {suggestion.kmPerDay} km/day free</p>
            <ul className="mt-1 grid grid-cols-2 gap-x-4 text-stone-600">
              {suggestion.breakdown.map((b) => (
                <li key={b.label} className="flex justify-between capitalize"><span>{b.label}</span><span>{b.amount >= 0 ? "+" : ""}{inr(b.amount)}</span></li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-stone-500">You can change any number. Renters can also message you to bargain.</p>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-5">
          <Field label="Price / day (₹)"><input name="price_per_day" type="number" min={500} value={f.price_per_day} onChange={set("price_per_day")} required className="input" /></Field>
          <Field label="Free km / day"><input name="km_per_day" type="number" min={0} value={f.km_per_day} onChange={set("km_per_day")} required className="input" /></Field>
          <Field label="Extra ₹ / km"><input name="extra_km_rate" type="number" min={0} value={f.extra_km_rate} onChange={set("extra_km_rate")} required className="input" /></Field>
          <Field label="Deposit (₹)"><input name="deposit" type="number" min={0} value={f.deposit} onChange={set("deposit")} className="input" /></Field>
          <Field label="Min. trip (days)"><input name="min_days" type="number" min={1} max={60} value={f.min_days} onChange={set("min_days")} className="input" /></Field>
        </div>
      </section>

      <button disabled={submitting} className="btn w-full py-4 text-base">{submitting ? "Publishing…" : "Publish listing"}</button>
    </form>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

function Step({ n, title, className = "" }: { n: number; title: string; className?: string }) {
  return (
    <h2 className={`section-title flex items-center gap-3 ${className}`}>
      <span className="bg-sunset grid h-8 w-8 place-items-center rounded-full font-sans text-sm font-extrabold text-white">{n}</span>
      {title}
    </h2>
  );
}
