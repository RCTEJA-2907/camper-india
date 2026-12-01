import { Binoculars, Building2, Castle, Droplets, Flag, Landmark, Mountain, Palmtree, Ship, Trees, Waves } from "lucide-react";

const ICONS = {
  town: Building2, pass: Mountain, lake: Waves, fort: Castle, beach: Palmtree, monastery: Flag,
  temple: Landmark, nature: Trees, waterfall: Droplets, viewpoint: Binoculars, backwater: Ship,
} as const;

export function PlaceKindIcon({ kind, className = "h-4 w-4" }: { kind: string; className?: string }) {
  const Icon = ICONS[kind as keyof typeof ICONS] ?? Flag;
  return <Icon className={className} />;
}
