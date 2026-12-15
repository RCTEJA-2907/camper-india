import type { MetadataRoute } from "next";
import { isNull } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { authConfig } from "@/lib/auth/config";
import { GUIDES } from "@/lib/guides";

// Built per request so new vans, stories and builder pages show up without a deploy.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (path: string) => `${authConfig.appUrl}${path}`;
  const pages: MetadataRoute.Sitemap = [
    { url: u("/"), changeFrequency: "daily", priority: 1 },
    { url: u("/guides"), changeFrequency: "weekly", priority: 0.8 },
    ...GUIDES.map((g) => ({ url: u(`/${g.slug}`), lastModified: g.updated, changeFrequency: "monthly" as const, priority: 0.9 })),
    { url: u("/circuits"), changeFrequency: "weekly", priority: 0.7 },
    { url: u("/stories"), changeFrequency: "daily", priority: 0.6 },
    { url: u("/builders"), changeFrequency: "weekly", priority: 0.7 },
  ];
  try {
    const { circuits, vans, stories, builders } = schema;
    const [c, v, s, b] = await Promise.all([
      db.select({ slug: circuits.slug }).from(circuits),
      db.select({ id: vans.id, at: vans.createdAt }).from(vans).where(isNull(vans.hiddenAt)),
      db.select({ id: stories.id, at: stories.updatedAt }).from(stories).where(isNull(stories.hiddenAt)),
      db.select({ slug: builders.slug, at: builders.updatedAt }).from(builders).where(isNull(builders.hiddenAt)),
    ]);
    pages.push(
      ...c.map((r) => ({ url: u(`/circuits/${r.slug}`), changeFrequency: "monthly" as const, priority: 0.7 })),
      ...v.map((r) => ({ url: u(`/vans/${r.id}`), lastModified: r.at, changeFrequency: "weekly" as const, priority: 0.6 })),
      ...s.map((r) => ({ url: u(`/stories/${r.id}`), lastModified: r.at, changeFrequency: "monthly" as const, priority: 0.5 })),
      ...b.map((r) => ({ url: u(`/builders/${r.slug}`), lastModified: r.at, changeFrequency: "monthly" as const, priority: 0.5 })),
    );
  } catch (e) {
    // The static pages are still worth serving if the database is briefly unreachable.
    console.error("sitemap: database query failed", e);
  }
  return pages;
}
