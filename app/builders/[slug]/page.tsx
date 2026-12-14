import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, CalendarClock, Check, Clock, Globe, Hammer, AtSign, MapPin, MessageSquareQuote, PencilLine, Plus, ShieldQuestion, Truck, Wrench } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getBuilderBySlug } from "@/lib/builder-queries";
import { listVans } from "@/lib/queries";
import { BuildVanCard } from "@/app/components/BuildVanCard";
import { KIND_LABEL, SERVICE_LABEL, VEHICLE_LABEL, priceRange } from "@/lib/builders";
import { YouTube } from "@/app/components/YouTube";
import { SourceEmbed } from "@/app/components/SourceEmbed";
import { HiddenNotice } from "@/app/components/HiddenNotice";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const b = await getBuilderBySlug((await params).slug);
  if (!b || b.hiddenAt) return {};
  return { title: `${b.name}, ${KIND_LABEL[b.kind]?.toLowerCase() ?? "campervan builder"} in ${b.city} · Camper India`, description: b.tagline || b.about.slice(0, 150) };
}

export default async function BuilderPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = await getBuilderBySlug((await params).slug);
  if (!b) notFound();
  const [user, vans, admin] = await Promise.all([currentUser(), listVans({ builderId: b.id }), isAdmin()]);
  const own = user?.id === b.ownerId;
  // Hidden by the team: only the owner and admins can still open it.
  if (b.hiddenAt && !own && !admin) notFound();
  const price = priceRange(b.priceFrom, b.priceTo);
  const photos = b.coverUrl ? [{ id: 0, url: b.coverUrl, caption: "" }, ...b.media] : b.media;
  const [hero, ...more] = photos;
  const years = b.since ? new Date().getFullYear() - b.since : null;
  const unclaimed = !b.ownerId;

  return (
    <div className="space-y-8">
      {b.hiddenAt && <HiddenNotice what="workshop page" reason={b.hiddenReason} admin={!own} />}
      <Link href="/builders" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> All builders
      </Link>

      {unclaimed && (
        <div className="flex flex-col gap-4 rounded-3xl bg-brand-50 p-5 ring-1 ring-brand-200 sm:flex-row sm:items-center sm:p-6">
          <ShieldQuestion className="h-9 w-9 shrink-0 text-brand-600" />
          <div className="flex-1 space-y-1">
            <p className="font-display text-lg font-bold text-stone-900">Unclaimed page. Is this your business?</p>
            <p className="text-sm text-stone-700">
              We made this page from public details about {b.name} so travellers can find them. Claim it free to edit it, add photos{b.kind === "builder" ? " of your builds" : " and list your vans"}, and get enquiries.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href={`/builders/${b.slug}/claim`} className="btn">Claim this page</Link>
            <Link href={`/builders/${b.slug}/report`} className="btn-outline">Not yours?</Link>
          </div>
        </div>
      )}

      {/* Gallery */}
      {hero ? (
        <div className="grid gap-2 overflow-hidden rounded-3xl sm:h-[440px] sm:grid-cols-4 sm:grid-rows-2">
          <img src={hero.url} alt={hero.caption || b.name} className="aspect-[4/3] h-full w-full object-cover sm:col-span-2 sm:row-span-2 sm:aspect-auto" />
          {more.slice(0, 4).map((m) => (
            <figure key={m.id} className="relative hidden sm:block">
              <img src={m.url} alt={m.caption} className="h-full w-full object-cover" />
              {m.caption && <figcaption className="absolute bottom-2 left-2 rounded-full bg-black/50 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">{m.caption}</figcaption>}
            </figure>
          ))}
        </div>
      ) : (
        <div className="bg-night grid h-48 place-items-center rounded-3xl"><Hammer className="h-14 w-14 text-white/30" /></div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-10">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">{KIND_LABEL[b.kind] ?? "Campervan builder"}</p>
              {b.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-2.5 py-0.5 text-xs font-bold text-forest-700 ring-1 ring-forest-100">
                  <BadgeCheck className="h-3.5 w-3.5" /> Verified by Camper India
                </span>
              )}
            </div>
            <h1 className="text-4xl font-extrabold sm:text-5xl">{b.name}</h1>
            {b.tagline && <p className="text-lg text-stone-600">{b.tagline}</p>}
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand-500" /> {b.city}{b.state ? `, ${b.state}` : ""}</span>
              {years !== null && years > 0 && <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-brand-500" /> Building since {b.since}</span>}
              {b.buildsDone && <span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-brand-500" /> {b.buildsDone}+ vans built</span>}
            </p>
            {(b.website || b.instagram) && (
              <p className="flex flex-wrap gap-2 pt-1">
                {b.instagram && (
                  <a href={`https://instagram.com/${b.instagram}`} target="_blank" rel="noopener noreferrer nofollow" className="chip"><AtSign className="h-4 w-4" /> @{b.instagram}</a>
                )}
                {b.website && (
                  <a href={b.website} target="_blank" rel="noopener noreferrer nofollow" className="chip"><Globe className="h-4 w-4" /> {new URL(b.website).hostname.replace(/^www\./, "")}</a>
                )}
              </p>
            )}
          </header>

          {b.about && (
            <section className="space-y-3">
              <h2 className="section-title">About the workshop</h2>
              <div className="space-y-3 text-stone-700">
                {b.about.split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
              </div>
            </section>
          )}

          {(b.services.length > 0 || b.baseVehicles.length > 0) && <section className="grid gap-6 sm:grid-cols-2">
            {b.services.length > 0 && <div className="space-y-3">
              <h2 className="section-title flex items-center gap-2"><Wrench className="h-5 w-5 text-brand-500" /> What they build</h2>
              <ul className="space-y-2">
                {b.services.map((s) => (
                  <li key={s} className="flex items-center gap-2 text-stone-700"><Check className="h-4 w-4 shrink-0 text-forest-600" /> {SERVICE_LABEL[s] ?? s}</li>
                ))}
              </ul>
            </div>}
            {b.baseVehicles.length > 0 && (
              <div className="space-y-3">
                <h2 className="section-title flex items-center gap-2"><Truck className="h-5 w-5 text-brand-500" /> Vehicles they work on</h2>
                <ul className="space-y-2">
                  {b.baseVehicles.map((v) => (
                    <li key={v} className="flex items-center gap-2 text-stone-700"><Check className="h-4 w-4 shrink-0 text-forest-600" /> {VEHICLE_LABEL[v] ?? v}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>}

          {(vans.length > 0 || own) && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="section-title">{b.kind === "rental" ? "Their vans" : <>Vans they&apos;ve built</>} <span className="font-sans text-base font-medium text-stone-400">{vans.length}</span></h2>
                {own && <Link href="/host/vans/new" className="btn-outline py-2"><Plus className="h-4 w-4" /> {b.kind === "rental" ? "Add a van" : "Add a van you built"}</Link>}
              </div>
              {vans.length === 0 ? (
                <p className="card text-sm text-stone-500">Add the vans you&apos;ve built, each with its own page, photos and video. Mark them for rent or showcase only.</p>
              ) : (
                <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
                  {vans.map((v) => <BuildVanCard key={v.id} van={v} />)}
                </div>
              )}
            </section>
          )}

          {b.embeds.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="section-title">{b.kind === "rental" ? "Their vans" : "Vans they've built"}, from their own channels</h2>
                <p className="mt-1 text-sm text-stone-500">
                  Posted by {b.name} on {[...new Set(b.embeds.map((e) => (e.kind === "youtube" ? "YouTube" : "Instagram")))].join(" and ")}. Shown here for reference only, not bookable on Camper India.
                  {b.website && <> More on <a href={b.website} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand-600 hover:underline">their website</a>.</>}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {b.embeds.map((e) => <SourceEmbed key={e.id} e={e} />)}
              </div>
            </section>
          )}

          {b.videoIds.length > 0 && (
            <section className="space-y-4">
              <h2 className="section-title">Build tours</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {b.videoIds.map((id) => <YouTube key={id} id={id} title={`${b.name} build tour`} />)}
              </div>
            </section>
          )}

          {photos.length > 1 && (
            <section className="space-y-4">
              <h2 className="section-title">Their builds <span className="font-sans text-base font-medium text-stone-400">{photos.length} photos</span></h2>
              <div className="columns-2 gap-3 sm:columns-3 [&>*]:mb-3">
                {photos.map((m) => (
                  <figure key={m.id} className="break-inside-avoid overflow-hidden rounded-2xl bg-white ring-1 ring-stone-900/[0.06]">
                    <img src={m.url} alt={m.caption} loading="lazy" className="w-full" />
                    {m.caption && <figcaption className="px-3 py-2 text-xs font-medium text-stone-600">{m.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Quote card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          {unclaimed ? (
          <div className="card space-y-4">
            <div>
              <p className="label">Not on Camper India yet</p>
              <p className="mt-1 text-sm text-stone-600">
                {b.name} hasn&apos;t claimed this page, so you can&apos;t {b.kind === "rental" ? "book" : "request a quote"} here yet.
                {(b.website || b.instagram) && " Reach them through their own links above."}
              </p>
            </div>
            <div className="space-y-2 border-t border-stone-100 pt-4">
              <p className="text-sm font-semibold text-stone-900">Run {b.name}?</p>
              <Link href={`/builders/${b.slug}/claim`} className="btn w-full py-3">Claim this page, free</Link>
              <p className="text-xs text-stone-500">Edit your details, add {b.kind === "rental" ? "your vans for travellers to book" : "your builds and get quote requests"}. No fees or commission in your first year.</p>
            </div>
            <Link href="/builders" className="btn-outline w-full">See builders taking quotes</Link>
          </div>
          ) : (
          <div className="card space-y-5">
            <div>
              <p className="label">Typical full build</p>
              <p className="font-display text-3xl font-extrabold">{price ?? "Ask for a quote"}</p>
              {b.leadWeeks && <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-500"><Clock className="h-4 w-4" /> About {b.leadWeeks} weeks from go-ahead</p>}
            </div>
            {own ? (
              <div className="space-y-2">
                <Link href="/workshop/profile" className="btn w-full py-3"><PencilLine className="h-4 w-4" /> Edit your profile</Link>
                <Link href="/workshop" className="btn-outline w-full">Quote requests</Link>
              </div>
            ) : (
              <Link href={`/builders/${b.slug}/quote`} className="btn w-full py-3"><MessageSquareQuote className="h-5 w-5" /> Get a free quote</Link>
            )}
            <ul className="space-y-2 border-t border-stone-100 pt-4 text-sm text-stone-600">
              <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-forest-600" /> Free, no obligation</li>
              <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-forest-600" /> Chat with {b.name} on Camper India</li>
              <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-forest-600" /> Their number is shared once you accept a quote</li>
              {b.stats.requests > 2 && (
                <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-forest-600" /> Replied to {b.stats.replied} of {b.stats.requests} requests</li>
              )}
            </ul>
          </div>
          )}
        </aside>
      </div>
    </div>
  );
}
