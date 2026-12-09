import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, or, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { inr } from "@/lib/pricing";
import { respondToOffer } from "@/app/actions";
import { AutoRefresh } from "./AutoRefresh";
import { Composer } from "./Composer";
import { Avatar } from "@/app/components/Avatar";
import { ArrowLeft, Tag } from "lucide-react";
import { SubmitButton } from "@/app/components/forms";

export const dynamic = "force-dynamic";

export default async function Thread({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { conversations: cv, vans, users, messages: msgs } = schema;
  const [c] = await db
    .select({
      id: cv.id, vanId: cv.vanId, renterId: cv.renterId, hostId: cv.hostId, title: vans.title, pricePerDay: vans.pricePerDay,
      cover: sql<string | null>`(SELECT url FROM van_media m WHERE m.van_id = ${vans.id} AND m.kind = 'image' ORDER BY sort LIMIT 1)`,
    })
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
    <div className="mx-auto flex h-[calc(100dvh-11rem)] max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_48px_-24px_rgba(28,25,23,0.3)] ring-1 ring-stone-900/[0.06] sm:h-[calc(100dvh-10rem)]">
      <AutoRefresh />
      <div className="flex items-center gap-3 border-b border-stone-100 px-4 py-3 sm:px-5">
        <Link href="/messages" aria-label="All messages" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-stone-500 hover:bg-stone-100 hover:text-stone-900">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Avatar name={other} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{other}</p>
          <p className="flex items-center gap-1.5 text-xs text-stone-500"><span className="h-2 w-2 rounded-full bg-teal-500" /> {isRenter ? "Host" : "Renter"}</p>
        </div>
        <Link href={`/vans/${c.vanId}`} className="flex max-w-[45%] items-center gap-2 rounded-2xl bg-stone-50 p-1.5 pr-3 ring-1 ring-stone-200 transition hover:ring-stone-900">
          {c.cover && <img src={c.cover} alt="" className="h-10 w-12 shrink-0 rounded-xl object-cover" />}
          <span className="min-w-0 text-xs leading-tight">
            <span className="block truncate font-bold">{c.title}</span>
            <span className="text-stone-500">listed {inr(c.pricePerDay)}/day</span>
          </span>
        </Link>
      </div>

      <div className="flex flex-1 flex-col-reverse overflow-y-auto bg-[radial-gradient(circle_at_1px_1px,#e7e5e4_1px,transparent_0)] bg-[size:20px_20px] bg-stone-50 p-4 sm:p-6">
        <ul className="space-y-3">
          {messages.length === 0 && (
            <li className="mx-auto max-w-xs rounded-2xl bg-white px-4 py-3 text-center text-sm text-stone-500 ring-1 ring-stone-200">
              👋 Say hello, ask about the van, or make an offer on the price.
            </li>
          )}
          {messages.map((m) => {
            const mine = m.senderId === user.id;
            return (
              <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-3xl px-4 py-2.5 shadow-sm ${
                    mine ? "bg-sunset rounded-br-md text-white" : "rounded-bl-md bg-white text-stone-900 ring-1 ring-stone-200"
                  }`}
                >
                  {m.offerPricePerDay && (
                    <div className={`mb-1.5 min-w-52 rounded-2xl px-4 py-3 ${mine ? "bg-white/15 ring-1 ring-white/25" : "bg-brand-50 ring-1 ring-brand-100"}`}>
                      <p className="flex items-center gap-1 text-[11px] font-bold tracking-wider uppercase opacity-80"><Tag className="h-3 w-3" /> Price offer</p>
                      <p className="font-display text-2xl font-extrabold">{inr(m.offerPricePerDay)} <span className="font-sans text-sm font-medium opacity-80">/ day</span></p>
                      <p className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold capitalize ${
                        m.offerStatus === "accepted" ? "bg-teal-500 text-white" : m.offerStatus === "declined" ? "bg-stone-500 text-white" : mine ? "bg-white/25" : "bg-amber-200 text-amber-900"
                      }`}>{m.offerStatus}</p>
                      {!mine && m.offerStatus === "pending" && (
                        <div className="mt-3 flex gap-2">
                          {(["accept", "decline"] as const).map((d) => (
                            <form key={d} action={respondToOffer}>
                              <input type="hidden" name="messageId" value={m.id} />
                              <input type="hidden" name="decision" value={d} />
                              <SubmitButton className={d === "accept" ? "btn px-4 py-1.5" : "btn-outline px-4 py-1.5"} pendingText={d === "accept" ? "Accepting…" : "Declining…"}>
                                {d === "accept" ? "Accept" : "Decline"}
                              </SubmitButton>
                            </form>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {m.body && <p className="whitespace-pre-line">{m.body}</p>}
                  <p className={`mt-1 text-right text-[10px] ${mine ? "text-white/75" : "text-stone-400"}`}>{new Date(m.createdAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}</p>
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
