import Link from "next/link";
import { sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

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
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Messages</h1>
      {convos.length === 0 && (
        <p className="card text-stone-500">
          No conversations yet. {user.role === "renter" ? "Open a van and tap “Message host”." : "Renters will reach you here."}
        </p>
      )}
      <ul className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white">
        {convos.map((c) => (
          <li key={c.id}>
            <Link href={`/messages/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50">
              <div className="min-w-0">
                <p className="font-semibold">{c.other} <span className="font-normal text-stone-400">· {c.title}</span></p>
                <p className="truncate text-sm text-stone-500">{c.last ?? "No messages yet"}</p>
              </div>
              {c.pending > 0 && <span className="shrink-0 rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">Offer waiting</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
