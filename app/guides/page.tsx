import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Campervan road trip guides for India · Camper India",
  description: "Routes, where to park overnight, best seasons and road tips for campervan trips across India: Spiti, Kerala, Coorg, the Konkan coast and Rajasthan.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <div className="space-y-10">
      <section className="max-w-2xl">
        <p className="eyebrow">Campervan guides</p>
        <h1 className="mt-2 text-4xl leading-tight font-extrabold sm:text-5xl">Road trip guides for India</h1>
        <p className="mt-3 text-stone-600 sm:text-lg">Where to drive, where to park for the night and when to go, written for campervans and motorhomes.</p>
      </section>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/${g.slug}`} className="group card flex flex-col overflow-hidden !p-0 transition hover:-translate-y-1">
            <div className={`bg-gradient-to-br p-5 text-white ${g.tone}`}>
              <p className="text-xs font-bold tracking-wide uppercase text-white/85">{g.eyebrow}</p>
              <h2 className="mt-2 text-2xl leading-tight font-extrabold">{g.title}</h2>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-5">
              <p className="text-sm text-stone-600">{g.description}</p>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-brand-600">Read the guide <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
