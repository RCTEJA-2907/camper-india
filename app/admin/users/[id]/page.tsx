import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin";
import { adminBookings, adminBuilders, adminLog, adminQuotes, adminReviews, adminStories, adminVans } from "@/lib/admin-queries";
import { fmtRange } from "@/lib/dates";
import { inr } from "@/lib/pricing";
import { Avatar } from "@/app/components/Avatar";
import { StatusBadge } from "@/app/components/StatusBadge";
import { QuoteStatus } from "@/app/components/QuoteStatus";
import { HideControl, SuspendControl, VerifyControl } from "../../ModControls";
import { HiddenTag, Pill, ago, when } from "../../ui";

// Everything one person has done on Camper India, with the moderation controls next to each post.
export default async function AdminUser({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdminPage();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, id) });
  if (!u) notFound();
  const [vans, builders, stories, reviews, bookings, quotes, log, checkins] = await Promise.all([
    adminVans({ userId: id }), adminBuilders({ userId: id }), adminStories({ userId: id }), adminReviews({ userId: id }),
    adminBookings({ userId: id }), adminQuotes({ userId: id }), adminLog({ targetType: "user", targetId: id }),
    db.select({ n: schema.placeCheckins.id }).from(schema.placeCheckins).where(eq(schema.placeCheckins.userId, id)),
  ]);

  return (
    <>
      <Link href="/admin/users" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900"><ArrowLeft className="h-4 w-4" /> All users</Link>

      <div className={`card flex flex-wrap items-start gap-5 ${u.suspendedAt ? "ring-rose-300" : ""}`}>
        <Avatar name={u.name} size="lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-2xl font-extrabold">{u.name}</h1>
          <p className="flex flex-wrap gap-1.5"><Pill>{u.role}</Pill>{u.suspendedAt && <Pill tone="rose">suspended {ago(u.suspendedAt)}</Pill>}</p>
          {u.suspendedReason && <p className="text-sm text-rose-700">Reason: {u.suspendedReason}</p>}
          <dl className="grid gap-x-6 gap-y-1 pt-2 text-sm sm:grid-cols-2">
            <div><dt className="inline text-stone-500">Email: </dt><dd className="inline">{u.email ?? "–"}{u.googleSub ? " (Google linked)" : ""}</dd></div>
            <div><dt className="inline text-stone-500">Phone: </dt><dd className="inline">{u.phone ?? (u.unverifiedPhone ? `${u.unverifiedPhone} (unverified)` : "–")}</dd></div>
            <div><dt className="inline text-stone-500">City: </dt><dd className="inline">{u.city ?? "–"}</dd></div>
            <div><dt className="inline text-stone-500">Joined: </dt><dd className="inline">{when(u.createdAt)}</dd></div>
            <div><dt className="inline text-stone-500">Check-ins: </dt><dd className="inline">{checkins.length}</dd></div>
            <div><dt className="inline text-stone-500">Account: </dt><dd className="inline">#{u.id}</dd></div>
          </dl>
          {!u.suspendedAt && <Link href={`/travellers/${u.id}`} target="_blank" className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-brand-600 hover:underline">Public profile <ExternalLink className="h-3.5 w-3.5" /></Link>}
        </div>
        {u.id !== me.user.id && <SuspendControl userId={u.id} suspended={!!u.suspendedAt} name={u.name} />}
      </div>

      <Section title="Workshop" count={builders.length}>
        {builders.map(({ builder: b }) => (
          <Row key={b.id} href={`/builders/${b.slug}`} title={b.name} sub={`${b.city} · ${b.verified ? "verified" : "not verified"} · ${ago(b.createdAt)}`} hidden={[b.hiddenAt, b.hiddenReason]}>
            <VerifyControl builderId={b.id} verified={b.verified} />
            <HideControl type="builder" id={b.id} hidden={!!b.hiddenAt} what="workshop" />
          </Row>
        ))}
      </Section>

      <Section title="Vans" count={vans.length}>
        {vans.map(({ van: v, bookings: nb }) => (
          <Row key={v.id} href={`/vans/${v.id}`} title={v.title} sub={`${v.city} · ${v.forRent ? `${inr(v.pricePerDay)}/day` : "showcase"} · ${nb} bookings · ${ago(v.createdAt)}`} hidden={[v.hiddenAt, v.hiddenReason]}>
            <HideControl type="van" id={v.id} hidden={!!v.hiddenAt} />
          </Row>
        ))}
      </Section>

      <Section title="Stories" count={stories.length}>
        {stories.map(({ story: s, cheers }) => (
          <Row key={s.id} href={`/stories/${s.id}`} title={s.title} sub={`${cheers} cheers · ${ago(s.createdAt)}`} hidden={[s.hiddenAt, s.hiddenReason]}>
            <HideControl type="story" id={s.id} hidden={!!s.hiddenAt} />
          </Row>
        ))}
      </Section>

      <Section title="Reviews written" count={reviews.length}>
        {reviews.map(({ review: r, vanTitle, vanId }) => (
          <Row key={r.id} href={`/vans/${vanId}`} title={`${"★".repeat(r.rating)} on ${vanTitle}`} sub={r.comment || "No comment"} hidden={[r.hiddenAt, r.hiddenReason]}>
            <HideControl type="review" id={r.id} hidden={!!r.hiddenAt} />
          </Row>
        ))}
      </Section>

      <Section title="Bookings (as renter or host)" count={bookings.length}>
        {bookings.map(({ booking: b, vanTitle, renterName, hostName }) => (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span><span className="font-semibold">{vanTitle}</span> <span className="text-stone-500">· {renterName} with {hostName} · {fmtRange(b.startDate, b.endDate)} · {inr(b.finalTotal ?? b.quotedTotal)}</span></span>
            <StatusBadge status={b.status} />
          </li>
        ))}
      </Section>

      <Section title="Quote requests (sent or received)" count={quotes.length}>
        {quotes.map(({ quote: q, builderName, requesterName }) => (
          <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span><span className="font-semibold">{requesterName} → {builderName}</span> <span className="text-stone-500">· {ago(q.createdAt)}</span></span>
            <QuoteStatus status={q.status} />
          </li>
        ))}
      </Section>

      <Section title="Moderation history" count={log.length}>
        {log.map((l) => (
          <li key={l.id} className="px-4 py-3 text-sm">
            <Pill tone={l.action === "suspend" ? "rose" : "green"}>{l.action}</Pill> <span className="text-stone-600">{l.reason}</span>
            <span className="block text-xs text-stone-400">{when(l.createdAt)} · {l.adminEmail}</span>
          </li>
        ))}
      </Section>
    </>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (!count) return null;
  return (
    <section className="space-y-2">
      <h2 className="section-title">{title} <span className="text-stone-400">{count}</span></h2>
      <ul className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-900/[0.06]">{children}</ul>
    </section>
  );
}

function Row({ href, title, sub, hidden, children }: { href: string; title: string; sub: string; hidden: [string | null, string | null]; children: React.ReactNode }) {
  return (
    <li className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 ${hidden[0] ? "bg-rose-50/40" : ""}`}>
      <div className="min-w-0">
        <Link href={href} target="_blank" className="font-semibold hover:text-brand-600 hover:underline">{title}</Link>
        <p className="text-xs text-stone-500">{sub}</p>
        <HiddenTag at={hidden[0]} reason={hidden[1]} />
      </div>
      <div className="flex flex-wrap items-start gap-2">{children}</div>
    </li>
  );
}
