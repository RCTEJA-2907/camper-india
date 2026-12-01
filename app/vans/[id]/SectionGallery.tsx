"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { SECTIONS } from "@/lib/sections";
import type { Media } from "@/lib/types";

type Item = Pick<Media, "id" | "kind" | "url" | "section" | "caption">;

/** The van's photos grouped by part of the van (exterior, sleeping, kitchen…), with a viewer. */
export function SectionGallery({ media }: { media: Item[] }) {
  const items = media.filter((m) => m.kind === "image");
  const tabs = [
    { key: "all", label: "All" },
    ...SECTIONS.filter((s) => items.some((m) => m.section === s.key)),
    ...(items.some((m) => !m.section) ? [{ key: "other", label: "Other" }] : []),
  ].map((t) => ({ ...t, items: items.filter((m) => t.key === "all" || (t.key === "other" ? !m.section : m.section === t.key)) }));
  const [tab, setTab] = useState("all");
  const [open, setOpen] = useState<number | null>(null);
  const shown = tabs.find((t) => t.key === tab)?.items ?? items;

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % shown.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + shown.length) % shown.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, shown.length]);

  const current = open !== null ? shown[open] : null;
  const label = (m: Item) => SECTIONS.find((s) => s.key === m.section)?.label;

  return (
    <section className="space-y-4">
      <h2 className="section-title">Look around the van</h2>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {tabs.map((t) => (
          <button
            key={t.key} type="button" onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === t.key ? "bg-ink-900 text-white" : "bg-white ring-1 ring-stone-300 hover:ring-stone-900"}`}
          >
            {t.label} <span className={tab === t.key ? "text-white/60" : "text-stone-400"}>{t.items.length}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {shown.map((m, i) => (
          <button key={m.id} type="button" onClick={() => setOpen(i)} className="group text-left">
            <span className="block aspect-[4/3] overflow-hidden rounded-2xl bg-stone-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={m.caption || label(m) || "Van photo"} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
            </span>
            {(m.caption || (tab === "all" && label(m))) && (
              <span className="mt-1.5 block text-sm leading-snug">
                {tab === "all" && label(m) && <span className="font-semibold">{label(m)}</span>}
                {tab === "all" && label(m) && m.caption && <span className="text-stone-400"> · </span>}
                <span className="text-stone-600">{m.caption}</span>
              </span>
            )}
          </button>
        ))}
      </div>

      {current && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4 text-white" onClick={() => setOpen(null)}>
          <div className="flex items-center justify-between">
            <p className="text-sm">
              <span className="font-semibold">{label(current) ?? "Photo"}</span>
              <span className="text-white/50"> · {open! + 1} of {shown.length}</span>
            </p>
            <button type="button" aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><X className="h-5 w-5" /></button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={current.url} alt={current.caption || "Van photo"} className="max-h-full max-w-full rounded-xl object-contain" />
            {shown.length > 1 && (
              <>
                <button type="button" aria-label="Previous" onClick={() => setOpen((open! - 1 + shown.length) % shown.length)} className="absolute left-0 grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><ChevronLeft className="h-6 w-6" /></button>
                <button type="button" aria-label="Next" onClick={() => setOpen((open! + 1) % shown.length)} className="absolute right-0 grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><ChevronRight className="h-6 w-6" /></button>
              </>
            )}
          </div>
          {current.caption && <p className="pt-3 text-center text-sm text-white/80">{current.caption}</p>}
        </div>
      )}
    </section>
  );
}
