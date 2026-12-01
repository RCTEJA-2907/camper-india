import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listBookings } from "@/lib/queries";
import { bookingTab, TAB_LABELS, type BookingTab } from "@/lib/bookings";
import { todayIso } from "@/lib/dates";
import { BookingList, Tabs } from "../components/BookingList";

export const dynamic = "force-dynamic";

const ORDER: BookingTab[] = ["upcoming", "requests", "ongoing", "past", "cancelled"];

export default async function Trips({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser("renter");
  const today = todayIso();
  const rows = await listBookings({ renterId: user.id });
  const byTab = Object.fromEntries(ORDER.map((t) => [t, rows.filter((r) => bookingTab(r.booking, today) === t)])) as Record<BookingTab, typeof rows>;
  const sp = await searchParams;
  const active = (ORDER.includes(sp.tab as BookingTab) ? sp.tab : ORDER.find((t) => byTab[t].length) ?? "upcoming") as BookingTab;
  if (active === "past") byTab.past.reverse();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My trips</h1>
      <Tabs base="/trips" active={active} tabs={ORDER.map((t) => ({ key: t, label: t === "requests" ? "Waiting for host" : TAB_LABELS[t], count: byTab[t].length }))} />
      <BookingList rows={byTab[active]} viewer="renter" empty="Nothing here yet." />
      {rows.length === 0 && <p className="text-sm"><Link href="/" className="text-brand-600">Find a van →</Link></p>}
    </div>
  );
}
