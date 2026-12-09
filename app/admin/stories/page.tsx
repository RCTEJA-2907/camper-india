import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { adminStories } from "@/lib/admin-queries";
import { HideControl } from "../ModControls";
import { Filters, HiddenTag, PageHead, Table, UserLink, ago, sp } from "../ui";

export default async function AdminStories({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdminPage();
  const { q, v } = await sp(searchParams);
  const rows = await adminStories({ q, v });
  return (
    <>
      <PageHead title="Stories" sub="Travel write-ups. Hidden stories disappear from lists and their page; the author sees your reason." />
      <Filters q={q} active={v} placeholder="Search title, text, author…" chips={[{ value: "", label: "All" }, { value: "visible", label: "Live" }, { value: "hidden", label: "Hidden" }]} />
      <Table head={["Story", "Author", "Posted", ""]} empty={!rows.length}>
        {rows.map(({ story: s, authorName, authorId, cheers }) => (
          <tr key={s.id} className={s.hiddenAt ? "bg-rose-50/40" : ""}>
            <td className="max-w-xl">
              <Link href={`/stories/${s.id}`} target="_blank" className="font-semibold hover:text-brand-600 hover:underline">{s.title}</Link>
              <p className="line-clamp-2 text-xs text-stone-500">{s.excerpt}</p>
              <p className="text-xs text-stone-400">{cheers} cheers{s.videoIds.length ? ` · ${s.videoIds.length} videos` : ""}</p>
              <HiddenTag at={s.hiddenAt} reason={s.hiddenReason} />
            </td>
            <td><UserLink id={authorId} name={authorName} /></td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(s.createdAt)}</td>
            <td><HideControl type="story" id={s.id} hidden={!!s.hiddenAt} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
