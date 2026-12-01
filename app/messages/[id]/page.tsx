import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { inr } from "@/lib/pricing";
import type { Message } from "@/lib/types";
import { respondToOffer } from "@/app/actions";
import { AutoRefresh } from "./AutoRefresh";
import { Composer } from "./Composer";

export const dynamic = "force-dynamic";

export default async function Thread({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const c = get<{ id: number; van_id: number; renter_id: number; host_id: number; title: string; price_per_day: number; renter: string; host: string }>(
    `SELECT c.*, v.title, v.price_per_day, r.name AS renter, h.name AS host FROM conversations c
     JOIN vans v ON v.id = c.van_id JOIN users r ON r.id = c.renter_id JOIN users h ON h.id = c.host_id
     WHERE c.id = ? AND (c.renter_id = ? OR c.host_id = ?)`,
    Number((await params).id), user.id, user.id,
  );
  if (!c) notFound();
  const messages = all<Message>("SELECT * FROM messages WHERE conversation_id = ? ORDER BY id", c.id);
  const isRenter = user.id === c.renter_id;
  const other = isRenter ? c.host : c.renter;

  return (
    <div className="mx-auto flex h-[calc(100vh-9rem)] max-w-3xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
      <AutoRefresh />
      <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3">
        <div>
          <p className="font-semibold">{other}</p>
          <Link href={`/vans/${c.van_id}`} className="text-sm text-brand-600">{c.title} · listed {inr(c.price_per_day)}/day</Link>
        </div>
        <Link href="/messages" className="text-sm text-stone-500">All messages</Link>
      </div>

      <div className="flex flex-1 flex-col-reverse overflow-y-auto p-4">
        <ul className="space-y-3">
          {messages.length === 0 && (
            <li className="text-center text-sm text-stone-400">
              Say hello, ask about the van, or make an offer on the price.
            </li>
          )}
          {messages.map((m) => {
            const mine = m.sender_id === user.id;
            return (
              <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${mine ? "bg-brand-600 text-white" : "bg-white ring-1 ring-stone-200"}`}>
                  {m.offer_price_per_day && (
                    <div className={`mb-1 rounded-lg px-3 py-2 ${mine ? "bg-white/15" : "bg-brand-50"}`}>
                      <p className="text-xs uppercase tracking-wide opacity-70">Price offer</p>
                      <p className="text-lg font-bold">{inr(m.offer_price_per_day)} / day</p>
                      <p className="text-xs capitalize opacity-80">{m.offer_status}</p>
                      {!mine && m.offer_status === "pending" && (
                        <div className="mt-2 flex gap-2">
                          {(["accept", "decline"] as const).map((d) => (
                            <form key={d} action={respondToOffer}>
                              <input type="hidden" name="messageId" value={m.id} />
                              <input type="hidden" name="decision" value={d} />
                              <button className={d === "accept" ? "btn px-3 py-1" : "btn-outline px-3 py-1"}>
                                {d === "accept" ? "Accept" : "Decline"}
                              </button>
                            </form>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {m.body && <p className="whitespace-pre-line">{m.body}</p>}
                  <p className={`mt-1 text-[10px] ${mine ? "text-white/70" : "text-stone-400"}`}>{m.created_at.slice(11, 16)} UTC</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <Composer conversationId={c.id} listedPrice={c.price_per_day} isRenter={isRenter} />
    </div>
  );
}
