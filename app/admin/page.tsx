import Link from "next/link";
import { BookOpen, CalendarCheck, Caravan, Flag, Hammer, MapPinCheck, MessageCircle, MessageSquareQuote, Star, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/admin";
import { adminLog, overviewCounts, recentActivity } from "@/lib/admin-queries";
import { inr } from "@/lib/pricing";
import { PageHead, Pill, ago } from "./ui";

export default async function AdminHome() {
  await requireAdminPage();
  const [c, activity, log] = await Promise.all([overviewCounts(), recentActivity(25), adminLog({ limit: 8 })]);

  const tiles = [
    { href: "/admin/users", icon: Users, label: "Users", value: c.users, sub: `${c.renters} renters · ${c.hosts} hosts · ${c.builder_accounts} builders`, week: c.users_week, alert: c.suspended ? `${c.suspended} suspended` : null },
    { href: "/admin/vans", icon: Caravan, label: "Vans", value: c.vans, sub: `${c.vans_for_rent} for rent · ${c.vans_showcase} showcase`, week: c.vans_week, alert: c.vans_hidden ? `${c.vans_hidden} hidden` : null },
    { href: "/admin/builders", icon: Hammer, label: "Workshops", value: c.builders, sub: `${c.builders_verified} verified · ${c.builders_unclaimed} unclaimed`, alert: c.builders_hidden ? `${c.builders_hidden} hidden` : null },
    { href: "/admin/claims", icon: Flag, label: "Page claims", value: c.claims_pending, sub: "waiting for you to check", alert: c.claims_pending ? `${c.claims_pending} to check` : null },
    { href: "/admin/quotes", icon: MessageSquareQuote, label: "Quote requests", value: c.quotes, sub: `${c.quotes_open} open · ${c.quotes_accepted} accepted` },
    { href: "/admin/bookings", icon: CalendarCheck, label: "Bookings", value: c.bookings, sub: `${c.bookings_requested} waiting · ${c.bookings_accepted} confirmed · ${c.bookings_completed} done`, extra: `${inr(c.booking_value)} confirmed value` },
    { href: "/admin/stories", icon: BookOpen, label: "Stories", value: c.stories, alert: c.stories_hidden ? `${c.stories_hidden} hidden` : null },
    { href: "/admin/reviews", icon: Star, label: "Reviews", value: c.reviews, alert: c.reviews_hidden ? `${c.reviews_hidden} hidden` : null },
    { href: "/admin/users", icon: MapPinCheck, label: "Check-ins", value: c.checkins, sub: `${c.circuit_follows} circuits followed · ${c.circuits_completed} completed`, week: c.checkins_week },
    { href: null, icon: MessageCircle, label: "Chats", value: c.conversations, sub: `${c.messages} messages` },
  ];

  return (
    <>
      <PageHead title="Overview" sub="Everything on Camper India at a glance. Hidden posts stay in the counts." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map((t) => {
          const body = (
            <>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-stone-500"><t.icon className="h-4 w-4" /> {t.label}</span>
                {!!t.week && <Pill tone="green">+{t.week} this week</Pill>}
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold">{t.value.toLocaleString("en-IN")}</p>
              {t.sub && <p className="mt-1 text-xs text-stone-500">{t.sub}</p>}
              {t.extra && <p className="mt-0.5 text-xs text-stone-500">{t.extra}</p>}
              {t.alert && <p className="mt-2"><Pill tone="rose">{t.alert}</Pill></p>}
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className="card p-5 transition hover:ring-stone-900/20">{body}</Link>
          ) : (
            <div key={t.label} className="card p-5">{body}</div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="space-y-3">
          <h2 className="section-title">Latest activity</h2>
          <ul className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-900/[0.06]">
            {activity.map((a) => (
              <li key={`${a.kind}-${a.id}`} className="flex items-start gap-3 px-4 py-3 text-sm">
                <Pill tone={KIND_TONE[a.kind] ?? "stone"}>{a.kind}</Pill>
                <div className="min-w-0 flex-1">
                  <Link href={a.href} className="font-semibold hover:text-brand-600 hover:underline">{a.label}</Link>
                  {a.who && a.whoId && <p className="text-xs text-stone-500">by <Link href={`/admin/users/${a.whoId}`} className="hover:underline">{a.who}</Link></p>}
                </div>
                <span className="shrink-0 text-xs text-stone-400">{ago(a.at)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Recent moderation</h2>
            <Link href="/admin/log" className="text-sm font-semibold text-brand-600 hover:underline">Full log</Link>
          </div>
          {log.length === 0 ? (
            <div className="card flex items-center gap-3 p-5 text-sm text-stone-500"><Flag className="h-4 w-4" /> No moderation yet. Hide a fake post from the Vans, Workshops, Stories or Reviews tabs.</div>
          ) : (
            <ul className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-900/[0.06]">
              {log.map((l) => (
                <li key={l.id} className="px-4 py-3 text-sm">
                  <p><Pill tone={l.action === "hide" || l.action === "suspend" ? "rose" : "green"}>{l.action}</Pill> <span className="text-stone-500">{l.targetType}</span> <span className="font-semibold">{l.targetLabel}</span></p>
                  {l.reason && <p className="mt-0.5 text-xs text-stone-500">{l.reason}</p>}
                  <p className="mt-0.5 text-xs text-stone-400">{ago(l.createdAt)} · {l.adminEmail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

const KIND_TONE: Record<string, "stone" | "rose" | "green" | "amber" | "violet" | "sky"> = {
  signup: "sky", van: "amber", workshop: "violet", story: "green", booking: "stone", quote: "violet", review: "amber", checkin: "green",
};
