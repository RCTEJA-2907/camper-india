import { requireAdminPage } from "@/lib/admin";
import { adminLog } from "@/lib/admin-queries";
import { PageHead, Pill, Table, when } from "../ui";

const HREF: Record<string, (id: number) => string> = {
  van: (id) => `/vans/${id}`, story: (id) => `/stories/${id}`, user: (id) => `/admin/users/${id}`, review: () => "/admin/reviews", builder: () => "/admin/builders",
};

export default async function AdminLogPage() {
  await requireAdminPage();
  const rows = await adminLog();
  return (
    <>
      <PageHead title="Moderation log" sub="Every hide, restore, suspension and verification, with who did it and why. Entries are never deleted." />
      <Table head={["When", "Action", "Item", "Reason", "By"]} empty={!rows.length}>
        {rows.map((l) => (
          <tr key={l.id}>
            <td className="text-xs whitespace-nowrap text-stone-500">{when(l.createdAt)}</td>
            <td><Pill tone={l.action === "hide" || l.action === "suspend" ? "rose" : l.action === "verify" ? "sky" : "green"}>{l.action}</Pill></td>
            <td><span className="text-xs text-stone-500">{l.targetType} #{l.targetId}</span> <a href={HREF[l.targetType]?.(l.targetId) ?? "#"} className="font-semibold hover:underline">{l.targetLabel}</a></td>
            <td className="max-w-sm text-xs text-stone-600">{l.reason}</td>
            <td className="text-xs text-stone-500">{l.adminEmail}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
