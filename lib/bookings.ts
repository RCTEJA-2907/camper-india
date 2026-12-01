// Booking lifecycle. Pure rules (usable on client and server):
//
//   requested ──host accepts──▶ accepted ──host completes (enters km)──▶ completed ──renter reviews
//       │ host declines / dates taken      │ renter or host cancels before pick-up
//       ▼                                   ▼
//    declined                            cancelled
//   (renter can also cancel a request)
import { todayIso } from "./dates";
import type { Booking } from "./types";

export type BookingAction = "accept" | "decline" | "cancel" | "complete" | "review";

export function allowedActions(
  b: Pick<Booking, "status" | "startDate" | "renterId">,
  ctx: { userId: number; hostId: number; reviewed: boolean; today?: string },
): BookingAction[] {
  const today = ctx.today ?? todayIso();
  const isHost = ctx.userId === ctx.hostId;
  const isRenter = ctx.userId === b.renterId;
  const out: BookingAction[] = [];
  if (b.status === "requested") {
    if (isHost && b.startDate >= today) out.push("accept");
    if (isHost) out.push("decline");
    if (isRenter) out.push("cancel");
  }
  if (b.status === "accepted") {
    if (isHost && b.startDate <= today) out.push("complete");
    if ((isHost || isRenter) && b.startDate > today) out.push("cancel");
  }
  if (b.status === "completed" && isRenter && !ctx.reviewed) out.push("review");
  return out;
}

/** Where a booking sits on the host's / renter's lists. */
export type BookingTab = "requests" | "upcoming" | "ongoing" | "past" | "cancelled";

export function bookingTab(b: Pick<Booking, "status" | "startDate" | "endDate">, today = todayIso()): BookingTab {
  if (b.status === "requested") return "requests";
  if (b.status === "declined" || b.status === "cancelled") return "cancelled";
  if (b.status === "completed") return "past";
  // accepted
  if (b.startDate > today) return "upcoming";
  return "ongoing"; // on the road, or back and waiting for the host to close it
}

export const TAB_LABELS: Record<BookingTab, string> = {
  requests: "Requests",
  upcoming: "Upcoming",
  ongoing: "On the road",
  past: "Completed",
  cancelled: "Cancelled / declined",
};
