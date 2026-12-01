// Kinds of place a circuit can stop at. Campsites, fuel and parking will join this list later.
export const PLACE_KINDS = {
  town: { label: "Town" },
  pass: { label: "Mountain pass" },
  lake: { label: "Lake" },
  fort: { label: "Fort & palace" },
  beach: { label: "Beach" },
  monastery: { label: "Monastery" },
  temple: { label: "Temple" },
  nature: { label: "Nature" },
  waterfall: { label: "Waterfall" },
  viewpoint: { label: "Viewpoint" },
  backwater: { label: "Backwaters" },
} as const;

export type PlaceKind = keyof typeof PLACE_KINDS;
export const placeKindLabel = (k: string) => PLACE_KINDS[k as PlaceKind]?.label ?? k;
