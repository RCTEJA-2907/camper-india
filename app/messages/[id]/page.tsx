import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, or } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { inr } from "@/lib/pricing";
import { respondToOffer } from "@/app/actions";
import { AutoRefresh } from "./AutoRefresh";
import { Composer } from "./Composer";

export const dynamic = "force-dynamic";

export default async function Thread({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { conversations: cv, vans, users, messages: msgs } = schema;
  const [c] = await db
    .select({ id: cv.id, vanId: cv.vanId, renterId: cv.renterId, hostId: cv.hostId, title: vans.title, pricePerDay: vans.pricePerDay })
    .from(cv)
    .innerJoin(vans, eq(vans.id, cv.vanId))
    .where(and(eq(cv.id, Number((await params).id)), or(eq(cv.renterId, user.id), eq(cv.hostId, user.id))));
  if (!c) notFound();
  const people = await db.select({ id: users.id, name: users.name }).from(users).where(or(eq(users.id, c.renterId), eq(users.id, c.hostId)));
  const nameOf = (id: number) => people.find((p) => p.id === id)?.name ?? "";
  const messages = await db.select().from(msgs).where(eq(msgs.conversationId, c.id)).orderBy(asc(msgs.id));
  const isRenter = user.id === c.renterId;
  const other = nameOf(isRenter ? c.hostId : c.renterId);

  return (
    <div className="mx-auto flex h-[calc(100vh-9rem)] max-w-3xl flex-col overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
      <AutoRefresh />
      <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3">
        <div>
          <p className="font-semibold">{other}</p>
          <Link href={`/vans/${c.vanId}`} className="text-sm text-brand-600">{c.title} · listed {inr(c.pricePerDay)}/day</Link>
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
            const mine = m.senderId === user.id;
            return (
              <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${mine ? "bg-brand-600 text-white" : "bg-white ring-1 ring-stone-200"}`}>
                  {m.offerPricePerDay && (
                    <div className={`mb-1 rounded-lg px-3 py-2 ${mine ? "bg-white/15" : "bg-brand-50"}`}>
                      <p className="text-xs uppercase tracking-wide opacity-70">Price offer</p>
                      <p className="text-lg font-bold">{inr(m.offerPricePerDay)} / day</p>
                      <p className="text-xs capitalize opacity-80">{m.offerStatus}</p>
                      {!mine && m.offerStatus === "pending" && (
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
                  <p className={`mt-1 text-[10px] ${mine ? "text-white/70" : "text-stone-400"}`}>{new Date(m.createdAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <Composer conversationId={c.id} listedPrice={c.pricePerDay} isRenter={isRenter} />
    </div>
  );
}
