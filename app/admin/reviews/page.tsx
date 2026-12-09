import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { adminReviews } from "@/lib/admin-queries";
import { HideControl } from "../ModControls";
import { Filters, HiddenTag, PageHead, Table, UserLink, ago, sp } from "../ui";

export default async function AdminReviews({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage();
  const { q, v } = await sp(searchParams);
  const rows = await adminReviews({ q, v });
  return (
    <>
      <PageHead title="Reviews" sub="Hidden reviews no longer count towards a van's rating." />
      <Filters q={q} active={v} placeholder="Search text, van, reviewer…" chips={[{ value: "", label: "All" }, { value: "visible", label: "Live" }, { value: "hidden", label: "Hidden" }]} />
      <Table head={["Review", "Van", "By", "When", ""]} empty={!rows.length}>
        {rows.map(({ review: r, vanTitle, vanId, authorName, authorId }) => (
          <tr key={r.id} className={r.hiddenAt ? "bg-rose-50/40" : ""}>
            <td className="max-w-md">
              <p className="font-bold text-amber-600">{"★".repeat(r.rating)}<span className="text-stone-300">{"★".repeat(5 - r.rating)}</span></p>
              <p className="text-stone-700">{r.comment || <span className="text-stone-400">No comment</span>}</p>
              {!r.bookingId && <p className="text-xs text-amber-700">Not tied to a booking</p>}
              <HiddenTag at={r.hiddenAt} reason={r.hiddenReason} />
            </td>
            <td><Link href={`/vans/${vanId}`} target="_blank" className="hover:text-brand-600 hover:underline">{vanTitle}</Link></td>
            <td><UserLink id={authorId} name={authorName} /></td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(r.createdAt)}</td>
            <td><HideControl type="review" id={r.id} hidden={!!r.hiddenAt} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
