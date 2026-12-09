import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { adminQuotes } from "@/lib/admin-queries";
import { VEHICLE_LABEL } from "@/lib/builders";
import { inr } from "@/lib/pricing";
import { QuoteStatus } from "@/app/components/QuoteStatus";
import { Filters, PageHead, Table, UserLink, ago, sp } from "../ui";

const STATUSES = ["new", "quoted", "accepted", "declined", "closed"];

export default async function AdminQuotes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage();
  const { status } = await sp(searchParams);
  const rows = await adminQuotes({ status: STATUSES.includes(status ?? "") ? status : undefined });
  return (
    <>
      <PageHead title="Quote requests" sub="Read-only. People asking builders for a van build." />
      <Filters param="status" active={status} placeholder="" chips={[{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: s }))]} />
      <Table head={["#", "Builder", "From", "Build", "Budget / quote", "Status", "Sent"]} empty={!rows.length}>
        {rows.map(({ quote: q, builderName, builderSlug, builderOwnerId, requesterName, requesterId, messages }) => (
          <tr key={q.id}>
            <td className="text-xs text-stone-400">{q.id}</td>
            <td>
              <Link href={`/builders/${builderSlug}`} target="_blank" className="hover:text-brand-600 hover:underline">{builderName}</Link>
              <p className="text-xs"><Link href={`/admin/users/${builderOwnerId}`} className="text-stone-500 hover:underline">owner</Link></p>
            </td>
            <td><UserLink id={requesterId} name={requesterName} /><p className="text-xs text-stone-500">{q.city}</p></td>
            <td className="max-w-xs text-xs text-stone-600">
              <p className="font-semibold">{VEHICLE_LABEL[q.baseVehicle] ?? q.baseVehicle}{q.sleeps ? ` · sleeps ${q.sleeps}` : ""}</p>
              <p className="line-clamp-2">{q.details}</p>
              <p className="text-stone-400">{messages} messages</p>
            </td>
            <td className="text-xs whitespace-nowrap">
              {q.budget ? <p>Budget {inr(q.budget)}</p> : null}
              {q.quotedAmount ? <p className="font-semibold">Quoted {inr(q.quotedAmount)}</p> : null}
            </td>
            <td><QuoteStatus status={q.status} /></td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(q.createdAt)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
