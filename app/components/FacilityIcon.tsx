import {
  Armchair, Bath, BedDouble, BedSingle, Bike, Camera, Check, CookingPot, Droplets, Fan, Flame, Heater, Microwave,
  PawPrint, PlugZap, Refrigerator, Sofa, Sun, Tent, Toilet, Tv, Umbrella, Utensils, BatteryCharging, Wifi, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  double_bed: BedDouble, bunk_beds: BedSingle, convertible_dinette: Sofa, pop_top: Tent, bedding: BedDouble,
  kitchen: Utensils, stove: Flame, fridge: Refrigerator, microwave: Microwave, sink: Droplets,
  toilet: Toilet, shower: Bath, hot_water: CookingPot,
  ac: Fan, heater: Heater, solar: Sun, inverter: BatteryCharging, charging: PlugZap,
  tv: Tv, wifi: Wifi, pet_friendly: PawPrint,
  awning: Umbrella, camping_gear: Armchair, bike_rack: Bike, cctv: Camera,
};

export function FacilityIcon({ k, className = "h-5 w-5" }: { k: string; className?: string }) {
  const Icon = ICONS[k] ?? Check;
  return <Icon className={className} strokeWidth={1.75} />;
}
