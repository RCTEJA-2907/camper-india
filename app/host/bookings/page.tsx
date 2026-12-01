import { requireUser } from "@/lib/auth";
import { listBookings } from "@/lib/queries";
import { bookingTab, TAB_LABELS, type BookingTab } from "@/lib/bookings";
import { todayIso } from "@/lib/dates";
import { BookingList, Tabs } from "../../components/BookingList";

export const dynamic = "force-dynamic";

const ORDER: BookingTab[] = ["requests", "upcoming", "ongoing", "past", "cancelled"];

export default async function HostBookings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const host = await requireUser("host");
  const today = todayIso();
  const rows = await listBookings({ hostId: host.id });
  const byTab = Object.fromEntries(ORDER.map((t) => [t, rows.filter((r) => bookingTab(r.booking, today) === t)])) as Record<BookingTab, typeof rows>;
  byTab.past.reverse();
  const sp = await searchParams;
  const active = (ORDER.includes(sp.tab as BookingTab) ? sp.tab : "requests") as BookingTab;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Bookings</h1>
      <Tabs base="/host/bookings" active={active} tabs={ORDER.map((t) => ({ key: t, label: TAB_LABELS[t], count: byTab[t].length }))} />
      {active === "ongoing" && byTab.ongoing.length > 0 && (
        <p className="text-sm text-stone-500">When a van is back, open the booking and enter the kilometres driven to close it.</p>
      )}
      <BookingList rows={byTab[active]} viewer="host" empty="Nothing here right now." />
    </div>
  );
}
