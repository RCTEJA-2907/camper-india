"use client";

import { useState } from "react";
import { createVan } from "@/app/actions";
import { FACILITIES, FACILITY_GROUPS, VAN_TYPES } from "@/lib/facilities";
import { inr, suggestPricing, type PricingSuggestion } from "@/lib/pricing";
import type { ListingDraft } from "@/lib/ai-listing";
import type { VanType } from "@/lib/types";
import { Hammer, ImagePlus, Lightbulb, Sparkles } from "lucide-react";
import { AiBuilder } from "./AiBuilder";
import { SECTIONS } from "@/lib/sections";
import type { Confidence } from "@/lib/ai-listing";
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

export interface BuilderChoice { id: number; name: string; city: string }

/** `workshop` = the signed-in person's own builder profile: they can add showcase-only builds. `builders` = workshops a host can credit. */
export function VanForm({ aiMode, workshop, builders = [] }: { aiMode: "claude" | "demo"; workshop?: BuilderChoice | null; builders?: BuilderChoice[] }) {
  const [forRent, setForRent] = useState(!workshop);
  const [f, setF] = useState<Fields>(EMPTY);
  const [facilities, setFacilities] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  // Fields the AI filled that the host hasn't touched yet, with how sure the AI was.
  const [aiFields, setAiFields] = useState<Map<string, Confidence>>(new Map());
  const [aiFacilities, setAiFacilities] = useState<Set<string>>(new Set());
  const [suggestion, setSuggestion] = useState<PricingSuggestion | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    if (aiFields.has(k)) setAiFields((m) => { const n = new Map(m); n.delete(k); return n; });
  };
  const ai = (k: keyof Fields) => aiFields.get(k);

  function applyDraft(dr: ListingDraft) {
    setDraft(dr);
    const conf = new Map<string, Confidence>();
    for (const c of dr.checks) {
      const prev = conf.get(c.field);
      if (!prev || rank(c.confidence) < rank(prev)) conf.set(c.field, c.confidence);
    }
    const filled: Partial<Record<keyof Fields, string>> = {};
    const put = (k: keyof Fields, v: string | number | undefined) => {
      if (v === undefined || v === null || v === "") return;
      filled[k] = String(v);
    };
    put("title", dr.title); put("description", dr.description); put("type", dr.type); put("make", dr.make);
    put("model", dr.model); put("year", dr.year); put("sleeps", dr.sleeps); put("seats", dr.seats); put("fuel", dr.fuel);
    put("transmission", dr.transmission); put("length_m", dr.length_m); put("mileage_kmpl", dr.mileage_kmpl);
    put("rules", dr.rules); put("city", dr.city); put("state", dr.state);
    const next = { ...f, ...filled } as Fields;
    setF(next);
    // Title and description are written, not observed, so they never get a confidence warning.
    setAiFields(new Map(Object.keys(filled).map((k) => [k, k === "title" || k === "description" ? "high" : conf.get(k) ?? "medium"])));
    const facs = new Set([...facilities, ...dr.facilities]);
    setFacilities(facs);
    setAiFacilities(new Set(dr.facilities));
    if (!f.price_per_day) suggest(next, facs);
  }

  function suggest(cur: Fields = f, facs: Set<string> = facilities) {
    const s = suggestPricing({
      type: cur.type,
      sleeps: Number(cur.sleeps) || 2,
      year: Number(cur.year) || null,
      transmission: cur.transmission,
      facilities: [...facs],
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

  const toggle = (k: string) => {
    setAiFacilities((p) => { const n = new Set(p); n.delete(k); return n; });
    setFacilities((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k); else n.add(k);
      return n;
    });
  };

  return (
    <form action={createVan} onSubmit={() => setSubmitting(true)} className="space-y-6">
      {/* 1. AI listing builder */}
      <AiBuilder mode={aiMode} onDraft={applyDraft} />

      {/* Builders: who built it, and is it for rent? */}
      {workshop ? (
        <section className="card space-y-4">
          <h2 className="section-title flex items-center gap-2"><Hammer className="h-5 w-5 text-brand-500" /> A van you built</h2>
          <input type="hidden" name="builder_id" value={workshop.id} />
          <input type="hidden" name="for_rent" value={forRent ? "yes" : "no"} />
          <div className="grid gap-3 sm:grid-cols-2">
            {([[false, "Showcase only", `Show it on ${workshop.name}'s page so people can ask for one like it.`], [true, "Also up for rent", "Renters can book it by the day, like any other van on Camper India."]] as const).map(([v, t, d]) => (
              <button type="button" key={t} onClick={() => setForRent(v)} className={`cursor-pointer rounded-2xl p-4 text-left ring-1 transition ${forRent === v ? "bg-brand-50 ring-2 ring-brand-500" : "ring-stone-200 hover:ring-stone-400"}`}>
                <span className="block font-bold">{t}</span>
                <span className="block text-xs text-stone-500">{d}</span>
              </button>
            ))}
          </div>
        </section>
      ) : builders.length > 0 ? (
        <section className="card space-y-2">
          <label className="block">
            <span className="label flex items-center gap-1.5"><Hammer className="h-3.5 w-3.5" /> Who built your van? (optional)</span>
            <select name="builder_id" defaultValue="" className="input">
              <option value="">I built it myself / not listed</option>
              {builders.map((b) => <option key={b.id} value={b.id}>{b.name}, {b.city}</option>)}
            </select>
          </label>
          <p className="text-xs text-stone-500">Your van will also show on the builder&apos;s page, which brings you renters.</p>
        </section>
      ) : null}

      {/* 2. Basics */}
      <section className="card grid gap-4 sm:grid-cols-2">
        <Step n={1} title="Basics" className="sm:col-span-2" />
        <Field label="Listing title" ai={ai("title")} className="sm:col-span-2"><input name="title" value={f.title} onChange={set("title")} required className="input" placeholder="e.g. Himalayan Wanderer: 4-berth Force Traveller" /></Field>
        <Field label="Description" ai={ai("description")} className="sm:col-span-2"><textarea name="description" value={f.description} onChange={set("description")} rows={draft ? 9 : 4} className="input" /></Field>
        <Field label={forRent ? "Pick-up city" : "City where it’s based"} ai={ai("city")}><input name="city" value={f.city} onChange={set("city")} required className="input" /></Field>
        <Field label="State" ai={ai("state")}><input name="state" value={f.state} onChange={set("state")} className="input" /></Field>
      </section>

      {/* 3. Specs */}
      <section className="card grid gap-4 sm:grid-cols-3">
        <Step n={2} title="Vehicle specs" className="sm:col-span-3" />
        <Field label="Type" ai={ai("type")}>
          <select name="type" value={f.type} onChange={set("type")} className="input">
            {VAN_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Make" ai={ai("make")}><input name="make" value={f.make} onChange={set("make")} className="input" placeholder="Force" /></Field>
        <Field label="Model" ai={ai("model")}><input name="model" value={f.model} onChange={set("model")} className="input" placeholder="Traveller" /></Field>
        <Field label="Year" ai={ai("year")}><input name="year" type="number" value={f.year} onChange={set("year")} className="input" /></Field>
        <Field label="Fuel" ai={ai("fuel")}>
          <select name="fuel" value={f.fuel} onChange={set("fuel")} className="input">
            {["diesel", "petrol", "cng", "electric"].map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
        <Field label="Transmission" ai={ai("transmission")}>
          <select name="transmission" value={f.transmission} onChange={set("transmission")} className="input">
            <option>manual</option><option>automatic</option>
          </select>
        </Field>
        <Field label="Seats while driving" ai={ai("seats")}><input name="seats" type="number" min={1} value={f.seats} onChange={set("seats")} className="input" /></Field>
        <Field label="Sleeps" ai={ai("sleeps")}><input name="sleeps" type="number" min={1} value={f.sleeps} onChange={set("sleeps")} className="input" /></Field>
        <Field label="Length (m)" ai={ai("length_m")}><input name="length_m" type="number" step="0.1" value={f.length_m} onChange={set("length_m")} className="input" /></Field>
        <Field label="Mileage (km/l)" ai={ai("mileage_kmpl")}><input name="mileage_kmpl" type="number" step="0.1" value={f.mileage_kmpl} onChange={set("mileage_kmpl")} className="input" /></Field>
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
                  {aiFacilities.has(x.key) && facilities.has(x.key) && <Sparkles className="h-3 w-3 text-brand-300" aria-label="Spotted by AI" />}
                </label>
              ))}
            </div>
          </div>
        ))}
        <Field label="House rules" ai={ai("rules")}><textarea name="rules" value={f.rules} onChange={set("rules")} rows={2} className="input" placeholder="No smoking inside. Pets on request." /></Field>
      </section>

      {/* 5. Photos & videos */}
      <section className="card space-y-2">
        <Step n={4} title="Photos & videos" />
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/40">
          <ImagePlus className="h-8 w-8 text-brand-500" />
          <span className="text-sm font-semibold">Choose photos and videos</span>
          <input name="media" type="file" multiple accept="image/*,video/*" className="block max-w-full text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-sm file:font-bold file:text-white" />
        </label>
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">These photos show the</span>
          <select name="media_section" defaultValue="" className="rounded-lg bg-white px-2 py-1 ring-1 ring-stone-300">
            <option value="">(mixed / no section)</option>
            {SECTIONS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
          </select>
        </label>
        <p className="text-xs text-stone-500">The first photo is the cover. Short walkaround videos (MP4) work well. After publishing you can sort every photo into sections from your dashboard.</p>
      </section>

      {/* 6. Pricing */}
      {forRent && <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Step n={5} title="Pricing" />
          <button type="button" onClick={() => suggest()} className="btn-outline"><Lightbulb className="h-4 w-4 text-amber-500" /> Suggest a price</button>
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
      </section>}

      {draft && (
        <label className="flex items-start gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-stone-200">
          <input type="checkbox" required className="mt-0.5 h-4 w-4 accent-[var(--color-brand-500)]" />
          <span>I&apos;ve checked the details the AI filled in, and they match {workshop ? "this build" : "my van"}. <span className="text-stone-500">{forRent ? "Renters book based on this listing." : "Customers ask for quotes based on it."}</span></span>
        </label>
      )}
      <button disabled={submitting} className="btn w-full py-4 text-base">{submitting ? "Publishing…" : forRent ? "Publish listing" : "Add to my workshop page"}</button>
    </form>
  );
}

function Field({ label, children, className = "", ai }: { label: string; children: React.ReactNode; className?: string; ai?: Confidence }) {
  return (
    <label className={`block ${className} ${ai ? "[&_.input]:bg-brand-50/60 [&_.input]:ring-2 [&_.input]:ring-brand-200" : ""}`}>
      <span className="label flex items-center gap-1.5">
        {label}
        {ai && <span className="inline-flex items-center gap-0.5 rounded-full bg-brand-100 px-1.5 text-[11px] font-bold text-brand-700 normal-case"><Sparkles className="h-3 w-3" />AI</span>}
        {ai && ai !== "high" && <span className="rounded-full bg-amber-100 px-1.5 text-[11px] font-bold text-amber-800 normal-case">Check</span>}
      </span>
      {children}
    </label>
  );
}

const rank = (c: Confidence) => (c === "low" ? 0 : c === "medium" ? 1 : 2);

function Step({ n, title, className = "" }: { n: number; title: string; className?: string }) {
  return (
    <h2 className={`section-title flex items-center gap-3 ${className}`}>
      <span className="bg-sunset grid h-8 w-8 place-items-center rounded-full font-sans text-sm font-extrabold text-white">{n}</span>
      {title}
    </h2>
  );
}
