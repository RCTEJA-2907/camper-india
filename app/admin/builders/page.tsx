import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { requireAdminPage } from "@/lib/admin";
import { adminBuilders } from "@/lib/admin-queries";
import { priceRange } from "@/lib/builders";
import { HideControl, VerifyControl } from "../ModControls";
import { Filters, HiddenTag, PageHead, Table, UserLink, ago, sp } from "../ui";

export default async function AdminBuilders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage();
  const { q, v } = await sp(searchParams);
  const rows = await adminBuilders({ q, v });
  return (
    <>
      <PageHead title="Workshops" sub="Builder pages. Verify the ones you've checked; hide fake ones (it also stops new quote requests)." />
      <Filters q={q} active={v} placeholder="Search name, city, owner…" chips={[{ value: "", label: "All" }, { value: "visible", label: "Live" }, { value: "hidden", label: "Hidden" }]} />
      <Table head={["Workshop", "Owner", "Details", "Joined", ""]} empty={!rows.length}>
        {rows.map(({ builder: b, ownerName, ownerId, ownerEmail, vans, quotes, photos }) => (
          <tr key={b.id} className={b.hiddenAt ? "bg-rose-50/40" : ""}>
            <td>
              <Link href={`/builders/${b.slug}`} target="_blank" className="inline-flex items-center gap-1 font-semibold hover:text-brand-600 hover:underline">
                {b.name} {b.verified && <BadgeCheck className="h-4 w-4 text-sky-600" />}
              </Link>
              <p className="text-xs text-stone-500">{b.city}{b.state ? `, ${b.state}` : ""}</p>
              <HiddenTag at={b.hiddenAt} reason={b.hiddenReason} />
            </td>
            <td>
              {ownerId && ownerName ? <UserLink id={ownerId} name={ownerName} /> : <span className="text-xs font-bold text-brand-700">Unclaimed{b.prefilled ? " (prefilled)" : ""}</span>}
              <p className="text-xs text-stone-500">{ownerEmail ?? b.contactEmail ?? ""}{b.phone ? ` · ${b.phone}` : ""}</p>
            </td>
            <td className="text-xs text-stone-600">
              <p>{priceRange(b.priceFrom, b.priceTo) ?? "No price"} · {b.buildsDone ?? "?"} builds</p>
              <p>{photos} photos · {vans} vans · {quotes} quote requests</p>
              {(b.website || b.instagram) && (
                <p className="space-x-2">
                  {b.website && <a href={b.website} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">website</a>}
                  {b.instagram && <a href={`https://instagram.com/${b.instagram}`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">@{b.instagram}</a>}
                </p>
              )}
            </td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(b.createdAt)}</td>
            <td>
              <div className="flex flex-wrap items-start gap-2">
                <VerifyControl builderId={b.id} verified={b.verified} />
                <HideControl type="builder" id={b.id} hidden={!!b.hiddenAt} what="workshop" />
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
