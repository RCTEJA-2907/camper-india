import { requireUser } from "@/lib/auth";
import { listBookings } from "@/lib/queries";
import { bookingTab, TAB_LABELS, type BookingTab } from "@/lib/bookings";
import { todayIso } from "@/lib/dates";
import { BookingList, PageHeader, Tabs } from "../../components/BookingList";

export const dynamic = "force-dynamic";

const ORDER: BookingTab[] = ["requests", "upcoming", "ongoing", "past", "cancelled"];

export default async function HostBookings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const host = await requireUser("host", "/host/bookings");
  const today = todayIso();
  const rows = await listBookings({ hostId: host.id });
  const byTab = Object.fromEntries(ORDER.map((t) => [t, rows.filter((r) => bookingTab(r.booking, today) === t)])) as Record<BookingTab, typeof rows>;
  byTab.past.reverse();
  const sp = await searchParams;
  const active = (ORDER.includes(sp.tab as BookingTab) ? sp.tab : "requests") as BookingTab;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Host" title="Bookings" sub="Every request and trip across your vans." />
      <Tabs base="/host/bookings" active={active} tabs={ORDER.map((t) => ({ key: t, label: TAB_LABELS[t], count: byTab[t].length }))} />
      {active === "ongoing" && byTab.ongoing.length > 0 && (
        <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900 ring-1 ring-indigo-100">When a van is back, open the booking and enter the kilometres driven to close it.</p>
      )}
      <BookingList rows={byTab[active]} viewer="host" empty="Nothing here right now." />
    </div>
  );
}
