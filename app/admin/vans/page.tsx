import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { adminVans } from "@/lib/admin-queries";
import { inr } from "@/lib/pricing";
import { HideControl } from "../ModControls";
import { Filters, HiddenTag, PageHead, Pill, Table, UserLink, ago, sp } from "../ui";

export default async function AdminVans({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage();
  const { q, v } = await sp(searchParams);
  const rows = await adminVans({ q, v });
  return (
    <>
      <PageHead title="Vans" sub="Every listing, rental and showcase. Hiding takes it out of search and stops new bookings; the host still sees it with your reason." />
      <Filters q={q} active={v} placeholder="Search title, city, host…" chips={[{ value: "", label: "All" }, { value: "visible", label: "Live" }, { value: "hidden", label: "Hidden" }]} />
      <Table head={["Van", "Host", "Details", "Listed", ""]} empty={!rows.length}>
        {rows.map(({ van, hostName, hostId, hostSuspended, builderName, cover, photos, bookings }) => (
          <tr key={van.id} className={van.hiddenAt ? "bg-rose-50/40" : ""}>
            <td>
              <div className="flex gap-3">
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-200">{cover && <img src={cover} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0">
                  <Link href={`/vans/${van.id}`} target="_blank" className="font-semibold hover:text-brand-600 hover:underline">{van.title}</Link>
                  <p className="text-xs text-stone-500">{van.city}{van.state ? `, ${van.state}` : ""} · #{van.id}</p>
                  <HiddenTag at={van.hiddenAt} reason={van.hiddenReason} />
                </div>
              </div>
            </td>
            <td>
              <UserLink id={hostId} name={hostName} />
              {hostSuspended && <p><Pill tone="rose">suspended</Pill></p>}
              {builderName && <p className="text-xs text-stone-500">Built by {builderName}</p>}
            </td>
            <td className="text-xs text-stone-600">
              <p>{van.forRent ? <>{inr(van.pricePerDay)}/day · {van.kmPerDay} km free</> : <Pill tone="violet">showcase</Pill>}</p>
              <p>{photos} photos · {bookings} bookings</p>
              {van.sourceVideoUrl && <p className="truncate max-w-[180px]"><a href={van.sourceVideoUrl} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">source video</a></p>}
            </td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(van.createdAt)}</td>
            <td><HideControl type="van" id={van.id} hidden={!!van.hiddenAt} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
