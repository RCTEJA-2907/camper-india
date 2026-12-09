import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { adminBookings } from "@/lib/admin-queries";
import { fmtRange } from "@/lib/dates";
import { inr } from "@/lib/pricing";
import { StatusBadge } from "@/app/components/StatusBadge";
import { Filters, PageHead, Table, UserLink, ago, sp } from "../ui";

const STATUSES = ["requested", "accepted", "completed", "declined", "cancelled"];

export default async function AdminBookings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage();
  const { status } = await sp(searchParams);
  const rows = await adminBookings({ status: STATUSES.includes(status ?? "") ? status : undefined });
  return (
    <>
      <PageHead title="Bookings" sub="Read-only. Every booking request and where it stands." />
      <Filters param="status" active={status} placeholder="" chips={[{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: s === "accepted" ? "confirmed" : s }))]} />
      <Table head={["#", "Van", "Renter", "Host", "Dates", "Total", "Status", "Requested"]} empty={!rows.length}>
        {rows.map(({ booking: b, vanTitle, vanId, renterName, renterId, hostName, hostId }) => (
          <tr key={b.id}>
            <td className="text-xs text-stone-400">{b.id}</td>
            <td><Link href={`/vans/${vanId}`} target="_blank" className="hover:text-brand-600 hover:underline">{vanTitle}</Link></td>
            <td><UserLink id={renterId} name={renterName} /></td>
            <td><UserLink id={hostId} name={hostName} /></td>
            <td className="text-xs whitespace-nowrap">{fmtRange(b.startDate, b.endDate)}</td>
            <td className="text-xs whitespace-nowrap">{inr(b.finalTotal ?? b.quotedTotal)}</td>
            <td><StatusBadge status={b.status} /></td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(b.createdAt)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
