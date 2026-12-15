import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowRight, Check, HelpCircle, MapPin, Route, Tent } from "lucide-react";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { vansNearCircuit } from "@/lib/community";
import { db, schema } from "@/lib/db";
import { authConfig } from "@/lib/auth/config";
import { VanCard } from "@/app/components/VanCard";

// Route and destination guides at short URLs: camperindia.com/spiti, /kerala, /coorg…
// Real routes (circuits, builders…) are static folders, so they always win over this segment.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ guide: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = guideBySlug((await params).guide);
  if (!g) return {};
  return {
    title: `${g.seoTitle} · Camper India`,
    description: g.description,
    alternates: { canonical: `/${g.slug}` },
    openGraph: { type: "article", title: g.seoTitle, description: g.description, url: `/${g.slug}`, modifiedTime: g.updated },
  };
}

export default async function GuidePage({ params }: Props) {
  const g = guideBySlug((await params).guide);
  if (!g) notFound();
  const [circuit, near] = await Promise.all([
    g.circuitSlug ? db.query.circuits.findFirst({ where: eq(schema.circuits.slug, g.circuitSlug), columns: { slug: true, title: true } }) : null,
    vansNearCircuit({ startCity: g.startCity }, null),
  ]);
  const others = GUIDES.filter((o) => o.slug !== g.slug);
  const url = `${authConfig.appUrl}/${g.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: g.title,
      description: g.description,
      dateModified: g.updated,
      mainEntityOfPage: url,
      publisher: { "@type": "Organization", name: "Camper India", url: authConfig.appUrl },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: g.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Guides", item: `${authConfig.appUrl}/guides` },
        { "@type": "ListItem", position: 2, name: g.title, item: url },
      ],
    },
  ];

  return (
    <article className="space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className={`relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden bg-gradient-to-br text-white sm:-mt-10 ${g.tone}`}>
        <div className="absolute inset-0 bg-gradient-to-r from-ink-900/80 via-ink-900/40 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-10 sm:px-6 sm:pt-24 sm:pb-14">
          <Link href="/guides" className="text-sm font-semibold text-white/75 hover:text-white">← All guides</Link>
          <p className="mt-4 text-xs font-bold tracking-[0.14em] uppercase text-white/80">{g.eyebrow}</p>
          <h1 className="mt-2 max-w-4xl text-4xl leading-[1.05] font-extrabold sm:text-6xl">{g.title}</h1>
          <p className="mt-4 max-w-2xl text-white/85 sm:text-lg">{g.description}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#vans" className="btn">Find a campervan near {g.startCity}</a>
            {circuit && (
              <Link href={`/circuits/${circuit.slug}`} className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold ring-1 ring-white/30 backdrop-blur hover:bg-white/25">
                <Route className="h-4 w-4" /> Follow the {circuit.title} circuit
              </Link>
            )}
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {g.facts.map((f) => (
          <div key={f.label} className="card !p-4">
            <dt className="text-xs font-bold tracking-wide text-stone-500 uppercase">{f.label}</dt>
            <dd className="mt-1 font-bold leading-snug">{f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="max-w-3xl space-y-10">
          <div className="space-y-4 text-lg text-stone-700">
            {g.intro.map((p) => <p key={p}>{p}</p>)}
          </div>

          <section className="space-y-5">
            <h2 className="section-title">{g.route.heading}</h2>
            <ol className="relative space-y-4 before:absolute before:top-5 before:bottom-5 before:left-[19px] before:w-0.5 before:bg-stone-200">
              {g.route.stops.map((s, i) => (
                <li key={s.name} className="relative flex gap-4">
                  <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-brand-400 bg-white text-sm font-extrabold text-brand-600 ring-4 ring-[#faf8f5]">{i + 1}</span>
                  <div className="pt-1.5">
                    <h3 className="text-lg font-bold">{s.name}</h3>
                    <p className="mt-1 text-stone-600">{s.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {g.sections.map((s) => (
            <section key={s.heading} className="space-y-3">
              <h2 className="section-title">{s.heading}</h2>
              {s.paragraphs?.map((p) => <p key={p} className="text-stone-700">{p}</p>)}
              {s.list && (
                <ul className="space-y-2">
                  {s.list.map((t) => <li key={t} className="flex gap-2 text-stone-700"><Check className="mt-1 h-4 w-4 shrink-0 text-forest-600" />{t}</li>)}
                </ul>
              )}
            </section>
          ))}

          <section className="space-y-4">
            <h2 className="section-title">Frequently asked questions</h2>
            <div className="space-y-3">
              {g.faqs.map((f) => (
                <details key={f.q} className="card group !p-5" open>
                  <summary className="flex cursor-pointer list-none items-start gap-2 font-bold"><HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />{f.q}</summary>
                  <p className="mt-2 pl-7 text-stone-700">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-3 !p-5">
            <p className="flex items-center gap-2 font-bold"><Tent className="h-4 w-4 text-forest-600" /> Plan it with Camper India</p>
            <ul className="space-y-2 text-sm text-stone-600">
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />Rent from real van owners, with price per day, free km and deposit shown up front</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />Chat with the host and make an offer before you book</li>
              <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />Check in at stops on a circuit and earn badges</li>
            </ul>
            <a href="#vans" className="btn w-full justify-center">See vans</a>
          </div>
          <div className="card space-y-2 !p-5">
            <p className="font-bold">More campervan guides</p>
            {others.map((o) => (
              <Link key={o.slug} href={`/${o.slug}`} className="flex items-center justify-between gap-2 rounded-lg py-1.5 text-sm font-semibold text-stone-700 hover:text-brand-600">
                {o.title} <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            ))}
          </div>
        </aside>
      </div>

      <section id="vans" className="scroll-mt-24 space-y-5">
        <div>
          <p className="eyebrow">Your ride</p>
          <h2 className="section-title mt-1">{near.close ? `Campervans near ${g.startCity}` : `Campervans you can rent`}</h2>
        </div>
        {near.vans.length ? (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {near.vans.map((v) => <VanCard key={v.id} van={v} />)}
          </div>
        ) : (
          <div className="card py-10 text-center text-stone-500">
            <MapPin className="mx-auto mb-2 h-6 w-6 text-brand-500" />
            Vans for this route are coming soon. <Link href="/host/vans/new" className="font-semibold text-brand-600 hover:underline">Own a campervan near {g.startCity}? List it.</Link>
          </div>
        )}
      </section>
    </article>
  );
}
