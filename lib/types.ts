export type Role = "renter" | "host";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  city: string | null;
}

export type VanType = "campervan" | "motorhome" | "caravan" | "4x4";

export interface Van {
  id: number;
  host_id: number;
  title: string;
  description: string;
  city: string;
  state: string;
  type: VanType;
  make: string;
  model: string;
  year: number | null;
  fuel: string;
  transmission: string;
  seats: number;
  sleeps: number;
  length_m: number | null;
  mileage_kmpl: number | null;
  facilities: string; // JSON
  rules: string;
  price_per_day: number;
  km_per_day: number;
  extra_km_rate: number;
  deposit: number;
  source_video_url: string | null;
  ai_draft: string | null;
  created_at: string;
}

export interface Media {
  id: number;
  van_id: number;
  kind: "image" | "video" | "embed";
  url: string;
  sort: number;
}

export interface Booking {
  id: number;
  van_id: number;
  renter_id: number;
  start_date: string;
  end_date: string;
  guests: number;
  est_km: number;
  price_per_day: number;
  quoted_total: number;
  status: "requested" | "accepted" | "declined" | "cancelled";
  created_at: string;
}

export interface Review {
  id: number;
  van_id: number;
  user_id: number;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  body: string;
  offer_price_per_day: number | null;
  offer_status: "pending" | "accepted" | "declined" | null;
  created_at: string;
}
