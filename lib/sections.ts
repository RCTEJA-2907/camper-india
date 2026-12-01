// Parts of a campervan that listing photos are grouped by. Stored in van_media.section.
// The AI builder tags frames with these; renters browse the van page section by section.
export const SECTIONS = [
  { key: "exterior", label: "Exterior" },
  { key: "cabin", label: "Driver's cabin" },
  { key: "living", label: "Living & dining" },
  { key: "sleeping", label: "Sleeping" },
  { key: "kitchen", label: "Kitchen" },
  { key: "bathroom", label: "Bathroom" },
  { key: "storage", label: "Storage" },
  { key: "power", label: "Power & utilities" },
  { key: "outdoor", label: "Outdoor & camping" },
] as const;

export type SectionKey = (typeof SECTIONS)[number]["key"];

export const SECTION_LABEL: Record<string, string> = Object.fromEntries(SECTIONS.map((s) => [s.key, s.label]));

export const isSection = (s: unknown): s is SectionKey => typeof s === "string" && s in SECTION_LABEL;
