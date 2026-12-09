// Demo campervan builders (made-up workshops, not real businesses) and quote requests to them.
import type { Theme } from "./scenes";

export interface SeedBuilder {
  owner: string; // owner's name
  name: string;
  slug: string;
  tagline: string;
  about: string;
  city: string;
  state: string;
  services: string[];
  vehicles: string[];
  priceFrom: number | null;
  priceTo: number | null;
  leadWeeks: number | null;
  buildsDone: number | null;
  since: number | null;
  verified: boolean;
  instagram?: string;
  theme: string; // key of THEMES
  photos: { kind: "outside" | "inside" | "camp"; caption: string; theme?: string }[];
}

export const SEED_BUILDERS: SeedBuilder[] = [
  {
    owner: "Kunal Deshpande", name: "Ghats & Gears Campervans", slug: "ghats-gears-campervans",
    tagline: "Off-grid Force Traveller and Winger builds, made in Pune",
    about: "We started in 2019 by converting our own Traveller for a Spiti trip. Since then we've built over thirty vans for families, couples and rental hosts across India.\n\nEvery build starts with a design call and a 3D layout. We take a 30% deposit, then you pay in three milestones: shell and insulation, electricals and furniture, and hand-over. All our electrical work uses lithium batteries with a 2-year warranty, and we help with caravan registration at the RTO.",
    city: "Pune", state: "Maharashtra",
    services: ["full_build", "electrical", "kitchen", "water", "climate", "rto"],
    vehicles: ["force_traveller", "tata_winger", "force_urbania"],
    priceFrom: 650000, priceTo: 1800000, leadWeeks: 10, buildsDone: 34, since: 2019, verified: true, instagram: "ghatsandgears.vans",
    theme: "himalaya",
    photos: [
      { kind: "outside", caption: "Traveller 3350 for a family of four" },
      { kind: "inside", caption: "Fixed bed and walnut kitchen" },
      { kind: "camp", caption: "400 Ah lithium, 600 W solar" },
      { kind: "outside", caption: "Winger build for a rental host", theme: "kerala" },
      { kind: "inside", caption: "Convertible dinette", theme: "kerala" },
    ],
  },
  {
    owner: "Tenzin Negi", name: "Dhauladhar Overland Works", slug: "dhauladhar-overland-works",
    tagline: "Pickup campers, roof tents and 4x4 kit for the high Himalaya",
    about: "Small workshop in Dharamshala doing what we love: making pickups and SUVs ready for Ladakh and Spiti. Removable camper boxes for D-Max and Hilux, hard-shell roof tents, diesel heaters, dual batteries and recovery gear.\n\nYou can drive up, we fit everything in 3 to 6 weeks, and you test it on a night camp in the hills with us before you leave.",
    city: "Dharamshala", state: "Himachal Pradesh",
    services: ["overland", "pop_top", "climate", "electrical"],
    vehicles: ["pickup", "suv"],
    priceFrom: 250000, priceTo: 1200000, leadWeeks: 6, buildsDone: 18, since: 2021, verified: true,
    theme: "ladakh",
    photos: [
      { kind: "outside", caption: "Hard-shell roof tent on a Thar" },
      { kind: "camp", caption: "Camp set-up at 4,200 m" },
      { kind: "inside", caption: "Camper box interior" },
    ],
  },
  {
    owner: "Anil Thomas", name: "Backwater Box Campers", slug: "backwater-box-campers",
    tagline: "Air-conditioned family campers with proper bathrooms",
    about: "We build for India's heat and humidity: good insulation, roof AC that runs on shore power, and a wet bath that actually stays dry. Most of our customers are families and rental operators in South India.\n\nWe also refurbish older camper builds: new upholstery, new electricals, fixing leaks.",
    city: "Kochi", state: "Kerala",
    services: ["full_build", "water", "climate", "interiors", "refurb"],
    vehicles: ["tata_winger", "force_urbania", "toyota_hiace"],
    priceFrom: 800000, priceTo: 2200000, leadWeeks: 12, buildsDone: 21, since: 2020, verified: false,
    theme: "kerala",
    photos: [
      { kind: "outside", caption: "Urbania family camper" },
      { kind: "inside", caption: "Wet bath and kitchen" },
    ],
  },
  {
    owner: "Mahendra Rathore", name: "Thar Nomad Coachworks", slug: "thar-nomad-coachworks",
    tagline: "Full motorhomes on truck and bus chassis",
    about: "Coach builders for 25 years, motorhomes for the last six. We build on Eicher and Ashok Leyland chassis: 6 berths, shower and toilet, 300 L water, generator and two ACs. Fully compliant for caravan registration.",
    city: "Jaipur", state: "Rajasthan",
    services: ["motorhome", "water", "climate", "electrical", "rto"],
    vehicles: ["truck"],
    priceFrom: 2500000, priceTo: 6000000, leadWeeks: 16, buildsDone: 12, since: 2018, verified: true,
    theme: "rajasthan",
    photos: [
      { kind: "outside", caption: "7.4 m motorhome on Eicher" },
      { kind: "inside", caption: "Lounge and galley" },
      { kind: "camp", caption: "Desert camp with awning out" },
    ],
  },
  {
    owner: "Divya Krishnan", name: "Tiffin Box Vans", slug: "tiffin-box-vans",
    tagline: "Budget micro-campers for two, ready in a month",
    about: "Your first campervan doesn't need to cost lakhs and lakhs. We turn Eecos and Supros into cosy weekend campers: bed platform, pull-out kitchen, fridge and a portable power station. Easy to drive and park in the city.",
    city: "Bengaluru", state: "Karnataka",
    services: ["full_build", "pop_top", "kitchen"],
    vehicles: ["maruti_eeco", "mahindra_supro"],
    priceFrom: 180000, priceTo: 450000, leadWeeks: 4, buildsDone: 7, since: 2024, verified: false,
    theme: "goa",
    photos: [
      { kind: "outside", caption: "Eeco pop-top" },
      { kind: "inside", caption: "Bed platform with storage" },
    ],
  },
];
