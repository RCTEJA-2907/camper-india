import Link from "next/link";
import { sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Avatar } from "@/app/components/Avatar";
import { ChevronRight, IndianRupee, MessagesSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Inbox() {
  const user = await requireUser();
  const { rows: convos } = await db.execute<{ id: number; title: string; other: string; last: string | null; pending: number }>(sql`
    SELECT c.id, v.title,
      CASE WHEN c.renter_id = ${user.id} THEN h.name ELSE r.name END AS other,
      (SELECT COALESCE(NULLIF(body, ''), 'Offer: ₹' || offer_price_per_day || '/day') FROM messages m
        WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last,
      (SELECT COUNT(*)::int FROM messages m WHERE m.conversation_id = c.id AND m.offer_status = 'pending' AND m.sender_id <> ${user.id}) AS pending,
      COALESCE((SELECT MAX(created_at) FROM messages m WHERE m.conversation_id = c.id), c.created_at) AS last_at
    FROM conversations c JOIN vans v ON v.id = c.van_id
    JOIN users h ON h.id = c.host_id JOIN users r ON r.id = c.renter_id
    WHERE c.renter_id = ${user.id} OR c.host_id = ${user.id}
    ORDER BY last_at DESC`);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="eyebrow">Inbox</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Messages</h1>
      </div>
      {convos.length === 0 && (
        <div className="card flex flex-col items-center gap-3 py-14 text-center">
          <MessagesSquare className="h-10 w-10 text-brand-500" />
          <p className="font-display text-xl font-bold">No conversations yet</p>
          <p className="text-stone-500">{user.role === "renter" ? "Open a van and tap “Message host”." : "Renters will reach you here."}</p>
        </div>
      )}
      {convos.length > 0 && (
        <ul className="overflow-hidden rounded-3xl bg-white ring-1 ring-stone-900/[0.06]">
          {convos.map((c) => (
            <li key={c.id} className="border-b border-stone-100 last:border-0">
              <Link href={`/messages/${c.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-brand-50/50">
                <Avatar name={c.other} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{c.other} <span className="font-normal text-stone-400">· {c.title}</span></p>
                  <p className="truncate text-sm text-stone-500">{c.last ?? "No messages yet"}</p>
                </div>
                {c.pending > 0 && (
                  <span className="bg-sunset inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                    <IndianRupee className="h-3 w-3" /> Offer waiting
                  </span>
                )}
                <ChevronRight className="h-5 w-5 shrink-0 text-stone-300" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
