import type * as s from "./db/schema";

export type User = typeof s.users.$inferSelect;
export type Role = User["role"];
export type Van = typeof s.vans.$inferSelect;
export type VanType = Van["type"];
export type Media = typeof s.vanMedia.$inferSelect;
export type Booking = typeof s.bookings.$inferSelect;
export type BookingStatus = Booking["status"];
export type BookingEvent = typeof s.bookingEvents.$inferSelect;
export type VanBlock = typeof s.vanBlocks.$inferSelect;
export type Review = typeof s.reviews.$inferSelect;
export type Message = typeof s.messages.$inferSelect;

/** One unavailable stretch on a van's calendar. Dates are [start, end). */
export interface CalendarRange {
  start: string;
  end: string;
  kind: "booked" | "requested" | "blocked";
  label: string;
  bookingId?: number;
  blockId?: number;
}
export type Circuit = typeof s.circuits.$inferSelect;
export type Place = typeof s.places.$inferSelect;
export type Story = typeof s.stories.$inferSelect;
export type Builder = typeof s.builders.$inferSelect;
export type BuilderMedia = typeof s.builderMedia.$inferSelect;
export type QuoteRequest = typeof s.quoteRequests.$inferSelect;
export type QuoteStatus = QuoteRequest["status"];
export type QuoteMessage = typeof s.quoteMessages.$inferSelect;
