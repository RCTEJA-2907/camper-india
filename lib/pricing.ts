// Suggested pricing: a base price per day with a free-km allowance and an
// extra-km rate. Pure functions so both the host form (client) and the server use them.
import type { VanType } from "./types";

export interface PricingInput {
  type: VanType;
  sleeps: number;
  year?: number | null;
  transmission?: string;
  facilities: string[];
}

export interface PricingSuggestion {
  pricePerDay: number;
  kmPerDay: number;
  extraKmRate: number;
  deposit: number;
  breakdown: { label: string; amount: number }[];
}

const TYPE_BASE: Record<VanType, { price: number; km: number; extraKm: number }> = {
  campervan: { price: 4500, km: 250, extraKm: 12 },
  "4x4": { price: 6000, km: 250, extraKm: 15 },
  motorhome: { price: 7500, km: 200, extraKm: 18 },
  caravan: { price: 3000, km: 300, extraKm: 6 }, // towable, renter's own vehicle pulls it
};

const FACILITY_PREMIUM: Record<string, number> = {
  ac: 800,
  toilet: 700,
  shower: 500,
  hot_water: 300,
  fridge: 300,
  kitchen: 400,
  solar: 300,
  inverter: 200,
  heater: 300,
  wifi: 200,
  tv: 150,
  awning: 150,
  microwave: 150,
};

const round100 = (n: number) => Math.round(n / 100) * 100;

export function suggestPricing(input: PricingInput): PricingSuggestion {
  const t = TYPE_BASE[input.type] ?? TYPE_BASE.campervan;
  const breakdown: PricingSuggestion["breakdown"] = [{ label: `Base for ${input.type}`, amount: t.price }];

  const extraSleepers = Math.max(0, input.sleeps - 2);
  if (extraSleepers) breakdown.push({ label: `${extraSleepers} extra berth(s)`, amount: extraSleepers * 600 });

  for (const f of input.facilities) {
    if (FACILITY_PREMIUM[f]) breakdown.push({ label: f.replace(/_/g, " "), amount: FACILITY_PREMIUM[f] });
  }

  let subtotal = breakdown.reduce((s, b) => s + b.amount, 0);
  const year = input.year ?? 0;
  if (year >= 2022) {
    breakdown.push({ label: "Newer vehicle (+10%)", amount: round100(subtotal * 0.1) });
  } else if (year && year < 2016) {
    breakdown.push({ label: "Older vehicle (-10%)", amount: -round100(subtotal * 0.1) });
  }
  if (input.transmission === "automatic") {
    subtotal = breakdown.reduce((s, b) => s + b.amount, 0);
    breakdown.push({ label: "Automatic (+5%)", amount: round100(subtotal * 0.05) });
  }

  const pricePerDay = round100(breakdown.reduce((s, b) => s + b.amount, 0));
  return {
    pricePerDay,
    kmPerDay: t.km,
    extraKmRate: t.extraKm,
    deposit: Math.ceil((pricePerDay * 2) / 1000) * 1000,
    breakdown,
  };
}

export interface TripEstimate {
  days: number;
  includedKm: number;
  extraKm: number;
  base: number;
  extraKmCost: number;
  total: number;
}

export function daysBetween(start: string, end: string): number {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Number.isFinite(ms) ? Math.max(1, Math.round(ms / 86_400_000)) : 1;
}

export function estimateTrip(
  van: { price_per_day: number; km_per_day: number; extra_km_rate: number },
  days: number,
  estKm: number,
): TripEstimate {
  const includedKm = van.km_per_day * days;
  const extraKm = Math.max(0, estKm - includedKm);
  const base = van.price_per_day * days;
  const extraKmCost = extraKm * van.extra_km_rate;
  return { days, includedKm, extraKm, base, extraKmCost, total: base + extraKmCost };
}

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
