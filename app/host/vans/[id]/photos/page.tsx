import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { SECTIONS, SECTION_LABEL } from "@/lib/sections";
import { addPhotos, updatePhotos } from "@/app/actions";
import { MediaItem } from "@/app/components/Media";
import { ArrowLeft, Check, ImagePlus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VanPhotos({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const host = await requireUser("host");
  const van = await db.query.vans.findFirst({ where: and(eq(schema.vans.id, Number((await params).id)), eq(schema.vans.hostId, host.id)) });
  if (!van) notFound();
  const sp = await searchParams;
  const media = await db.select().from(schema.vanMedia).where(eq(schema.vanMedia.vanId, van.id)).orderBy(asc(schema.vanMedia.sort));
  const images = media.filter((m) => m.kind === "image");
  const coverId = images[0]?.id;
  const counts = SECTIONS.map((s) => ({ ...s, n: images.filter((m) => m.section === s.key).length }));
  const untagged = images.filter((m) => !m.section).length;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link href="/host" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
        <p className="eyebrow">Photos by section</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{van.title}</h1>
        <p className="text-stone-500">Renters browse your van part by part. Put each photo in the section it shows and add a short caption.</p>
        <Link href={`/vans/${van.id}`} className="text-sm font-semibold text-brand-600 hover:underline">See how renters see it →</Link>
      </div>

      {(sp.saved || sp.added) && (
        <p className="flex items-center gap-2 rounded-2xl bg-forest-50 px-5 py-3 text-sm font-semibold text-forest-800 ring-1 ring-forest-100">
          <Check className="h-4 w-4" /> {sp.added ? `Added ${sp.added} photo${sp.added === "1" ? "" : "s"}.` : "Photos saved."}
        </p>
      )}

      <div className="flex flex-wrap gap-2 text-sm">
        {counts.map((c) => (
          <span key={c.key} className={`rounded-full px-3 py-1 font-semibold ${c.n ? "bg-ink-900 text-white" : "bg-white text-stone-400 ring-1 ring-stone-200"}`}>
            {c.label} {c.n}
          </span>
        ))}
        {untagged > 0 && <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-800">No section {untagged}</span>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form action={updatePhotos} className="card space-y-4">
          <input type="hidden" name="vanId" value={van.id} />
          {media.length === 0 && <p className="text-stone-500">No photos yet. Add some on the right.</p>}
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {media.map((m) => (
              <li key={m.id} className="space-y-2 rounded-2xl p-2 ring-1 ring-stone-200">
                <MediaItem m={m} className="aspect-[4/3] w-full rounded-xl" />
                {m.kind === "image" ? (
                  <>
                    <select name={`section_${m.id}`} defaultValue={m.section ?? ""} aria-label="Section" className="input py-1.5 text-sm">
                      <option value="">No section</option>
                      {SECTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                    </select>
                    <input name={`caption_${m.id}`} defaultValue={m.caption} maxLength={80} placeholder="Caption, e.g. Double bed with reading lights" aria-label="Caption" className="input py-1.5 text-sm" />
                    <div className="flex items-center justify-between text-sm">
                      <label className="inline-flex items-center gap-1.5"><input type="radio" name="cover" value={m.id} defaultChecked={m.id === coverId} /> Cover</label>
                      <label className="inline-flex items-center gap-1.5 text-rose-700"><input type="checkbox" name="remove" value={m.id} /> Remove</label>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between text-sm text-stone-500">
                    <span>{m.kind === "video" ? "Video" : "YouTube / Instagram"}{m.section ? ` · ${SECTION_LABEL[m.section]}` : ""}</span>
                    <label className="inline-flex items-center gap-1.5 text-rose-700"><input type="checkbox" name="remove" value={m.id} /> Remove</label>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {media.length > 0 && <button className="btn w-full">Save photos</button>}
        </form>

        <aside>
          <form action={addPhotos} className="card space-y-3">
            <h2 className="section-title flex items-center gap-2"><ImagePlus className="h-5 w-5 text-brand-500" /> Add photos</h2>
            <input type="hidden" name="vanId" value={van.id} />
            <label className="block"><span className="label">Section</span>
              <select name="section" defaultValue="" className="input">
                <option value="">No section</option>
                {SECTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </label>
            <label className="block"><span className="label">Caption (optional)</span>
              <input name="caption" maxLength={80} className="input" placeholder="Applies to every photo you add now" />
            </label>
            <input name="photos" type="file" multiple required accept="image/*,video/*" className="block max-w-full text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-sm file:font-bold file:text-white" />
            <button className="btn w-full">Upload</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
