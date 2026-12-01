import "server-only";
import { all, get } from "./db";
import type { Media, Van } from "./types";

export type VanCard = Van & { cover: string | null; rating: number | null; review_count: number };

export interface VanFilters {
  city?: string;
  sleeps?: number;
  type?: string;
  maxPrice?: number;
  hostId?: number;
}

export function listVans(f: VanFilters = {}): VanCard[] {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (f.city) { where.push("(v.city LIKE ? OR v.state LIKE ?)"); params.push(`%${f.city}%`, `%${f.city}%`); }
  if (f.sleeps) { where.push("v.sleeps >= ?"); params.push(f.sleeps); }
  if (f.type) { where.push("v.type = ?"); params.push(f.type); }
  if (f.maxPrice) { where.push("v.price_per_day <= ?"); params.push(f.maxPrice); }
  if (f.hostId) { where.push("v.host_id = ?"); params.push(f.hostId); }
  return all<VanCard>(
    `SELECT v.*,
       (SELECT url FROM van_media m WHERE m.van_id = v.id AND m.kind = 'image' ORDER BY sort LIMIT 1) AS cover,
       (SELECT AVG(rating) FROM reviews r WHERE r.van_id = v.id) AS rating,
       (SELECT COUNT(*) FROM reviews r WHERE r.van_id = v.id) AS review_count
     FROM vans v ${where.length ? "WHERE " + where.join(" AND ") : ""}
     ORDER BY v.created_at DESC, v.id DESC`,
    ...params,
  );
}

export function getVan(id: number) {
  const van = get<Van & { host_name: string; host_city: string | null; host_since: string }>(
    `SELECT v.*, u.name AS host_name, u.city AS host_city, u.created_at AS host_since
     FROM vans v JOIN users u ON u.id = v.host_id WHERE v.id = ?`,
    id,
  );
  if (!van) return null;
  const media = all<Media>("SELECT * FROM van_media WHERE van_id = ? ORDER BY sort", id);
  const reviews = all<{ id: number; rating: number; comment: string; created_at: string; name: string }>(
    `SELECT r.id, r.rating, r.comment, r.created_at, u.name FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.van_id = ? ORDER BY r.id DESC`,
    id,
  );
  const rating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  return { van, media, reviews, rating };
}

/** Price per day for this renter: an offer the host accepted in chat beats the listed price. */
export function agreedPrice(van: Van, renterId: number): number {
  const offer = get<{ offer_price_per_day: number }>(
    `SELECT m.offer_price_per_day FROM messages m JOIN conversations c ON c.id = m.conversation_id
     WHERE c.van_id = ? AND c.renter_id = ? AND m.offer_status = 'accepted'
     ORDER BY m.id DESC LIMIT 1`,
    van.id,
    renterId,
  );
  return offer?.offer_price_per_day ?? van.price_per_day;
}
