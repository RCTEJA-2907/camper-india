import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, Clock, IndianRupee, MessageCircle, Phone, Send, Tag, X } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { getQuoteFor } from "@/lib/builder-queries";
import { SERVICE_LABEL, TIMELINE_LABEL, VEHICLE_LABEL, lakh } from "@/lib/builders";
import { formatPhone } from "@/lib/phone";
import { respondToQuote, sendQuoteMessage } from "@/app/builder-actions";
import { Avatar } from "@/app/components/Avatar";
import { QuoteStatus } from "@/app/components/QuoteStatus";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quote · Camper India" };

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function QuoteThread({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string }> }) {
  const { id } = await params;
  const user = await requireUser(undefined, `/quotes/${id}`);
  const q = await getQuoteFor(Number(id), user.id);
  if (!q) notFound();
  const { sent } = await searchParams;
  const r = q.quote;
  const isBuilder = q.builderOwnerId === user.id;

  // Opening the page marks it read for this side.
  const now = new Date().toISOString();
  await db.update(schema.quoteRequests).set(isBuilder ? { builderSeenAt: now } : { requesterSeenAt: now }).where(eq(schema.quoteRequests.id, r.id));

  const other = isBuilder ? q.requesterName : q.builderName;
  const openStatus = r.status === "new" || r.status === "quoted";
  const lastQuoteId = [...q.messages].reverse().find((m) => m.amount)?.id;
  const requesterPhone = r.contactPhone ?? q.requesterPhone ?? q.requesterUnverifiedPhone;
  const likeVan = r.vanId ? await db.query.vans.findFirst({ where: eq(schema.vans.id, r.vanId), columns: { id: true, title: true } }) : null;
  const wa = (e164: string) => `https://wa.me/${e164.replace(/^\+/, "")}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href={isBuilder ? "/workshop" : "/quotes"} className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> {isBuilder ? "Builder dashboard" : "Your quotes"}
      </Link>

      {sent && (
        <div className="flex items-start gap-3 rounded-2xl bg-forest-50 p-4 ring-1 ring-forest-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest-600" />
          <p className="text-sm text-forest-800"><b>Request sent to {q.builderName}.</b> They&apos;ll reply here with questions or a price. Ask a couple more builders to compare.</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Conversation */}
        <section className="flex min-h-[520px] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_48px_-24px_rgba(28,25,23,0.3)] ring-1 ring-stone-900/[0.06]">
          <header className="flex items-center gap-3 border-b border-stone-100 px-5 py-3">
            <Avatar name={other} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{isBuilder ? other : <Link href={`/builders/${q.builderSlug}`} className="hover:text-brand-600">{other}</Link>}</p>
              <p className="text-xs text-stone-500">{isBuilder ? "Wants a quote" : "Campervan builder"} · asked {time(r.createdAt)}</p>
            </div>
            <QuoteStatus status={r.status} />
          </header>

          <div className="flex-1 space-y-3 bg-[radial-gradient(circle_at_1px_1px,#e7e5e4_1px,transparent_0)] bg-[size:20px_20px] bg-stone-50 p-4 sm:p-6">
            <Bubble mine={!isBuilder} who={q.requesterName} at={r.createdAt}>
              <p className="mb-1 text-[11px] font-bold tracking-wider uppercase opacity-75">Quote request</p>
              <p className="whitespace-pre-line">{r.details}</p>
            </Bubble>
            {q.messages.map((m, i) => {
              const mine = m.senderId === user.id;
              return (
                <Bubble key={m.id} mine={mine} who={m.senderId === q.builderOwnerId ? q.builderName : q.requesterName} at={m.createdAt} id={i === q.messages.length - 1 ? "latest" : undefined}>
                  {m.amount && (
                    <div className={`mb-1.5 min-w-56 rounded-2xl px-4 py-3 ${mine ? "bg-white/15 ring-1 ring-white/25" : "bg-brand-50 ring-1 ring-brand-100"}`}>
                      <p className="flex items-center gap-1 text-[11px] font-bold tracking-wider uppercase opacity-80"><Tag className="h-3 w-3" /> Quote</p>
                      <p className="font-display text-3xl font-extrabold">{lakh(m.amount)}</p>
                      <p className="text-sm opacity-80">₹{m.amount.toLocaleString("en-IN")}{m.weeks ? ` · ready in about ${m.weeks} weeks` : ""}</p>
                      {m.id !== lastQuoteId && <p className="mt-1 text-xs opacity-70">Replaced by a newer quote</p>}
                      {!isBuilder && m.id === lastQuoteId && r.status === "quoted" && (
                        <div className="mt-3 flex gap-2">
                          {(["accept", "decline"] as const).map((d) => (
                            <form key={d} action={respondToQuote}>
                              <input type="hidden" name="quoteId" value={r.id} />
                              <input type="hidden" name="decision" value={d} />
                              <button className={d === "accept" ? "btn px-4 py-1.5" : "btn-outline px-4 py-1.5"}>{d === "accept" ? "Accept quote" : "Decline"}</button>
                            </form>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {m.body && <p className="whitespace-pre-line">{m.body}</p>}
                </Bubble>
              );
            })}
            {q.messages.length === 0 && (
              <p className="mx-auto max-w-sm rounded-2xl bg-white px-4 py-3 text-center text-sm text-stone-500 ring-1 ring-stone-200">
                {isBuilder ? "Ask anything you need to know, or send a price straight away." : `${q.builderName} has your request. Their reply will show up here.`}
              </p>
            )}
          </div>

          <form action={sendQuoteMessage} className="space-y-3 border-t border-stone-100 bg-white p-4">
            <input type="hidden" name="quoteId" value={r.id} />
            {isBuilder && openStatus && (
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-brand-50/60 p-3 ring-1 ring-brand-100">
                <label className="block">
                  <span className="label flex items-center gap-1"><IndianRupee className="h-3 w-3" /> Your price (₹)</span>
                  <input name="amount" inputMode="numeric" placeholder={r.budget ? String(r.budget) : "750000"} className="input" />
                </label>
                <label className="block">
                  <span className="label flex items-center gap-1"><Clock className="h-3 w-3" /> Weeks to build</span>
                  <input name="weeks" type="number" min={1} max={104} placeholder="8" className="input" />
                </label>
                <p className="col-span-2 text-xs text-stone-500">Leave the price empty to just send a message.</p>
              </div>
            )}
            <div className="flex items-end gap-2">
              <textarea name="body" rows={2} placeholder={isBuilder ? "What's included, what you need to know, next steps…" : `Message ${q.builderName}…`} className="input flex-1 resize-none" />
              <button className="btn h-11 w-11 shrink-0 px-0" aria-label="Send"><Send className="h-4 w-4" /></button>
            </div>
          </form>
        </section>

        {/* Request summary */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {r.status === "accepted" && (
            <div className="card space-y-3 bg-forest-50 ring-forest-100">
              <p className="flex items-center gap-2 font-display text-lg font-bold text-forest-800"><CheckCircle2 className="h-5 w-5" /> Quote accepted</p>
              <p className="text-sm text-forest-800/80">Talk directly to plan the build, the deposit and a visit to the workshop.</p>
              {isBuilder ? (
                requesterPhone ? (
                  <ContactButtons phone={requesterPhone} wa={wa(requesterPhone)} />
                ) : <p className="text-sm">They didn&apos;t leave a number. Reply here.</p>
              ) : q.builderPhone ? (
                <ContactButtons phone={q.builderPhone} wa={wa(q.builderPhone)} />
              ) : <p className="text-sm">{q.builderName} will reach out here.</p>}
            </div>
          )}

          <div className="card space-y-4">
            <p className="font-display text-lg font-bold">The request</p>
            {likeVan && (
              <Link href={`/vans/${likeVan.id}`} className="block rounded-xl bg-brand-50 px-3 py-2 text-sm ring-1 ring-brand-100 hover:ring-brand-400">
                <span className="block text-xs font-bold tracking-wide text-brand-700 uppercase">Wants one like</span>
                <span className="font-semibold">{likeVan.title}</span>
              </Link>
            )}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <Item k="Base vehicle" v={VEHICLE_LABEL[r.baseVehicle] ?? r.baseVehicle} wide />
              <Item k="Vehicle" v={r.ownsVehicle ? "Already has it" : "Needs one"} />
              <Item k="Sleeps" v={r.sleeps ? String(r.sleeps) : "Not said"} />
              <Item k="Budget" v={r.budget ? `up to ${lakh(r.budget)}` : "Not sure yet"} />
              <Item k="When" v={TIMELINE_LABEL[r.timeline] ?? r.timeline} />
              {r.city && <Item k="Lives in" v={r.city} />}
              {r.quotedAmount && <Item k="Latest quote" v={`${lakh(r.quotedAmount)}${r.quotedWeeks ? `, ${r.quotedWeeks} weeks` : ""}`} />}
            </dl>
            {r.services.length > 0 && (
              <div>
                <p className="label">Wants</p>
                <div className="flex flex-wrap gap-1.5">
                  {r.services.map((s) => <span key={s} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{SERVICE_LABEL[s] ?? s}</span>)}
                </div>
              </div>
            )}
            {isBuilder && requesterPhone && r.status !== "accepted" && (
              <p className="flex items-center gap-2 rounded-xl bg-stone-50 px-3 py-2 text-sm ring-1 ring-stone-200">
                <Phone className="h-4 w-4 text-stone-500" /> {formatPhone(requesterPhone)}
              </p>
            )}
          </div>

          {openStatus && (
            <form action={respondToQuote}>
              <input type="hidden" name="quoteId" value={r.id} />
              <input type="hidden" name="decision" value="close" />
              <button className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-stone-500 hover:text-rose-600">
                <X className="h-4 w-4" /> {isBuilder ? "Can't take this build on" : "Close this request"}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

function Bubble({ mine, who, at, id, children }: { mine: boolean; who: string; at: string; id?: string; children: React.ReactNode }) {
  return (
    <div id={id} className={`flex scroll-mt-28 ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-3xl px-4 py-2.5 shadow-sm ${mine ? "bg-sunset rounded-br-md text-white" : "rounded-bl-md bg-white text-stone-900 ring-1 ring-stone-200"}`}>
        {children}
        <p className={`mt-1 text-right text-[10px] ${mine ? "text-white/75" : "text-stone-400"}`}>{mine ? "You" : who} · {time(at)}</p>
      </div>
    </div>
  );
}

function Item({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-xs text-stone-500">{k}</dt>
      <dd className="font-semibold">{v}</dd>
    </div>
  );
}

function ContactButtons({ phone, wa }: { phone: string; wa: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <a href={wa} target="_blank" rel="noopener noreferrer" className="btn py-2"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
      <a href={`tel:${phone}`} className="btn-outline py-2"><Phone className="h-4 w-4" /> {formatPhone(phone)}</a>
    </div>
  );
}
