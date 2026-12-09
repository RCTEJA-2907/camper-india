import { requireAdminPage } from "@/lib/admin";
import { adminUsers } from "@/lib/admin-queries";
import { Avatar } from "@/app/components/Avatar";
import { SuspendControl } from "../ModControls";
import { Filters, PageHead, Pill, Table, UserLink, ago, sp } from "../ui";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireAdminPage();
  const { q, role } = await sp(searchParams);
  const rows = await adminUsers({ q, role: role === "suspended" ? undefined : role, suspended: role === "suspended" });
  return (
    <>
      <PageHead title="Users" sub="Everyone with an account. Open someone to see everything they've posted." />
      <Filters q={q} param="role" active={role} placeholder="Search name, email, phone, city…" chips={[
        { value: "", label: "All" }, { value: "renter", label: "Renters" }, { value: "host", label: "Hosts" }, { value: "builder", label: "Builders" }, { value: "suspended", label: "Suspended" },
      ]} />
      <Table head={["Person", "Contact", "Activity", "Joined", "Last sign-in", ""]} empty={!rows.length}>
        {rows.map(({ user: u, vans, stories, bookings, workshop, lastSeen }) => (
          <tr key={u.id} className={u.suspendedAt ? "bg-rose-50/40" : ""}>
            <td>
              <div className="flex items-center gap-2.5">
                <Avatar name={u.name} size="sm" />
                <div>
                  <UserLink id={u.id} name={u.name} />
                  <p className="flex flex-wrap gap-1 pt-0.5">
                    <Pill>{u.role}</Pill>
                    {u.suspendedAt && <Pill tone="rose" title={u.suspendedReason ?? undefined}>suspended</Pill>}
                    {u.id === me.user.id && <Pill tone="sky">you</Pill>}
                  </p>
                </div>
              </div>
            </td>
            <td className="text-xs text-stone-600">
              <p>{u.email ?? <span className="text-stone-400">no email</span>}{u.googleSub ? " (Google)" : ""}</p>
              <p>{u.phone ?? (u.unverifiedPhone ? `${u.unverifiedPhone} (unverified)` : <span className="text-stone-400">no phone</span>)}</p>
              {u.city && <p className="text-stone-400">{u.city}</p>}
            </td>
            <td className="text-xs text-stone-600">
              {workshop && <p>Workshop: {workshop}</p>}
              <p>{vans} vans · {stories} stories · {bookings} bookings</p>
            </td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(u.createdAt)}</td>
            <td className="text-xs whitespace-nowrap text-stone-500">{ago(lastSeen)}</td>
            <td>{u.id !== me.user.id && <SuspendControl userId={u.id} suspended={!!u.suspendedAt} name={u.name} />}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
