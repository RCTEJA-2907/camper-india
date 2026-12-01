// The single list of facilities a van can have. Keys are stored in vans.facilities.
// `keywords` drive the video auto-fill stub (lib/ai-listing.ts).
export interface Facility {
  key: string;
  label: string;
  group: "Sleeping" | "Kitchen" | "Bathroom" | "Power & climate" | "Comfort" | "Outdoor";
  keywords: string[];
}

export const FACILITIES: Facility[] = [
  { key: "double_bed", label: "Double bed", group: "Sleeping", keywords: ["double bed", "queen bed", "king bed"] },
  { key: "bunk_beds", label: "Bunk beds", group: "Sleeping", keywords: ["bunk"] },
  { key: "convertible_dinette", label: "Dinette converts to bed", group: "Sleeping", keywords: ["dinette", "convertible bed", "converts into a bed"] },
  { key: "pop_top", label: "Pop-top / roof tent", group: "Sleeping", keywords: ["pop top", "pop-top", "roof tent", "rooftop tent"] },
  { key: "bedding", label: "Bedding & pillows", group: "Sleeping", keywords: ["bedding", "pillow", "blanket", "linen"] },
  { key: "kitchen", label: "Kitchenette", group: "Kitchen", keywords: ["kitchen", "kitchenette", "cooking"] },
  { key: "stove", label: "Gas stove", group: "Kitchen", keywords: ["stove", "burner", "hob", "induction"] },
  { key: "fridge", label: "Fridge", group: "Kitchen", keywords: ["fridge", "refrigerator", "cooler box"] },
  { key: "microwave", label: "Microwave", group: "Kitchen", keywords: ["microwave", "oven"] },
  { key: "sink", label: "Sink with running water", group: "Kitchen", keywords: ["sink", "running water", "water tank"] },
  { key: "toilet", label: "Toilet", group: "Bathroom", keywords: ["toilet", "washroom", "commode", "cassette"] },
  { key: "shower", label: "Shower", group: "Bathroom", keywords: ["shower", "bathroom"] },
  { key: "hot_water", label: "Hot water", group: "Bathroom", keywords: ["hot water", "geyser", "water heater"] },
  { key: "ac", label: "Air conditioning", group: "Power & climate", keywords: ["ac", "a/c", "air conditioned", "air conditioning", "air-conditioned"] },
  { key: "heater", label: "Heater", group: "Power & climate", keywords: ["heater", "heating", "diesel heater"] },
  { key: "solar", label: "Solar panels", group: "Power & climate", keywords: ["solar"] },
  { key: "inverter", label: "Inverter / power backup", group: "Power & climate", keywords: ["inverter", "battery", "power backup", "lithium"] },
  { key: "charging", label: "Charging points", group: "Power & climate", keywords: ["charging", "usb", "socket"] },
  { key: "tv", label: "TV / entertainment", group: "Comfort", keywords: ["tv", "television", "speaker", "music system"] },
  { key: "wifi", label: "Wi-Fi hotspot", group: "Comfort", keywords: ["wifi", "wi-fi", "hotspot"] },
  { key: "pet_friendly", label: "Pet friendly", group: "Comfort", keywords: ["pet", "dog"] },
  { key: "awning", label: "Awning", group: "Outdoor", keywords: ["awning"] },
  { key: "camping_gear", label: "Camping chairs & table", group: "Outdoor", keywords: ["camping chair", "folding table", "camping gear"] },
  { key: "bike_rack", label: "Bike rack", group: "Outdoor", keywords: ["bike rack", "cycle rack"] },
  { key: "cctv", label: "Reverse camera / CCTV", group: "Outdoor", keywords: ["reverse camera", "cctv", "dashcam", "dash cam"] },
];

export const FACILITY_BY_KEY = Object.fromEntries(FACILITIES.map((f) => [f.key, f]));

export const FACILITY_GROUPS = Array.from(new Set(FACILITIES.map((f) => f.group)));

export const VAN_TYPES = [
  { key: "campervan", label: "Campervan" },
  { key: "motorhome", label: "Motorhome" },
  { key: "caravan", label: "Caravan (towable)" },
  { key: "4x4", label: "4x4 camper" },
] as const;

export function parseFacilities(json: string | null | undefined): string[] {
  try {
    const v = JSON.parse(json ?? "[]");
    return Array.isArray(v) ? v.filter((k) => typeof k === "string") : [];
  } catch {
    return [];
  }
}
