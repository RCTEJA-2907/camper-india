// Campervan builders: the services they offer, the vehicles they build on, and quote-request choices.
// Plain data, safe to import from client components.

/** What a business on the builders pages does (builders.kind). */
export const KIND_LABEL: Record<string, string> = {
  builder: "Campervan builder",
  rental: "Campervan rentals",
  both: "Campervan builder and rentals",
};

export const BUILDER_SERVICES = [
  { key: "full_build", label: "Full campervan build" },
  { key: "motorhome", label: "Motorhome / coach build" },
  { key: "pop_top", label: "Pop-top & roof beds" },
  { key: "electrical", label: "Electricals, solar & lithium" },
  { key: "kitchen", label: "Kitchen & cabinetry" },
  { key: "water", label: "Water, shower & toilet" },
  { key: "climate", label: "Heater, AC & insulation" },
  { key: "overland", label: "4x4 & overland kit" },
  { key: "interiors", label: "Upholstery & interiors" },
  { key: "rto", label: "RTO & caravan registration help" },
  { key: "refurb", label: "Repairs & refurbishing" },
] as const;
export type BuilderService = (typeof BUILDER_SERVICES)[number]["key"];
export const SERVICE_LABEL: Record<string, string> = Object.fromEntries(BUILDER_SERVICES.map((s) => [s.key, s.label]));

export const BASE_VEHICLES = [
  { key: "force_traveller", label: "Force Traveller" },
  { key: "force_urbania", label: "Force Urbania" },
  { key: "tata_winger", label: "Tata Winger" },
  { key: "mahindra_supro", label: "Mahindra Supro / Jeeto" },
  { key: "maruti_eeco", label: "Maruti Eeco" },
  { key: "toyota_hiace", label: "Toyota HiAce / Commuter" },
  { key: "pickup", label: "Pickup with camper box (D-Max, Hilux, Scorpio-N)" },
  { key: "suv", label: "SUV with roof tent (Thar, Jimny, Fortuner)" },
  { key: "truck", label: "Truck / bus chassis (Eicher, Ashok Leyland)" },
  { key: "other", label: "Something else" },
] as const;
export const VEHICLE_LABEL: Record<string, string> = Object.fromEntries(BASE_VEHICLES.map((v) => [v.key, v.label]));
/** Short names for chips on cards. */
export const vehicleShort = (k: string) => VEHICLE_LABEL[k]?.replace(/\s*\(.*\)$/, "").replace(/ \/ .*/, "") ?? k;

export const TIMELINES = [
  { key: "asap", label: "As soon as possible" },
  { key: "3m", label: "In the next 3 months" },
  { key: "6m", label: "In 3 to 6 months" },
  { key: "exploring", label: "Just exploring prices" },
] as const;
export const TIMELINE_LABEL: Record<string, string> = Object.fromEntries(TIMELINES.map((t) => [t.key, t.label]));

/** Budget buckets on the quote form (upper bound, INR). */
export const BUDGETS = [300000, 600000, 1000000, 1500000, 2500000, 4000000] as const;

export const QUOTE_STATUS_LABEL: Record<string, string> = {
  new: "New request",
  quoted: "Quote sent",
  accepted: "Accepted",
  declined: "Declined",
  closed: "Closed",
};

/** ₹6.5L, ₹12L, ₹1.2Cr: how Indians talk about build prices. */
export function lakh(n: number): string {
  if (n >= 1e7) return `₹${+(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `₹${+(n / 1e5).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

export function priceRange(from: number | null, to: number | null): string | null {
  if (from && to) return `${lakh(from)} – ${lakh(to)}`;
  if (from) return `from ${lakh(from)}`;
  if (to) return `up to ${lakh(to)}`;
  return null;
}

/** URL-safe slug from a workshop name: "Ghats & Gears Vans" → "ghats-gears-vans". */
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").slice(0, 48) || "builder";

/** "@handle", "instagram.com/handle/" or a full URL → "handle". */
export function instagramHandle(raw: string): string | null {
  const m = raw.trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com\/)?@?([\w.]{1,30})\/?(?:\?.*)?$/i);
  return m ? m[1] : null;
}

export function websiteUrl(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.hostname.includes(".") ? u.toString().replace(/\/$/, "") : null;
  } catch {
    return null;
  }
}
