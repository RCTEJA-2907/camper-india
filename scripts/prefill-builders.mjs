// Creates the unclaimed builder and rental-company pages listed in prefill-builders-data.mjs.
// Safe to run any number of times: it only ever adds pages, never changes or re-creates one.
// It skips a business whose slug, website or Instagram is already on a page (it joined on its own, or
// its page was already made), so claimed, edited or hidden pages stay exactly as they are.
// Runs after migrations on every start (scripts/migrate.mjs), and from `npm run prefill` (run-prefill.mjs) / `npm run seed`.
// Plain JS so the production image can run it.
import pg from "pg";
import { PREFILL_BUILDERS } from "./prefill-builders-data.mjs";

const host = (url) => {
  if (!url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return (u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "")).toLowerCase();
  } catch {
    return null;
  }
};
const siteUrl = (s) => (s ? `https://${s.replace(/^https?:\/\//i, "").replace(/\/$/, "")}` : null);

/** @param {pg.Pool | pg.Client} db */
export async function prefillBuilders(db, { log = console.log } = {}) {
  const { rows } = await db.query("SELECT slug, website, instagram FROM builders");
  const slugs = new Set(rows.map((r) => r.slug));
  const sites = new Set(rows.map((r) => host(r.website)).filter(Boolean));
  const handles = new Set(rows.map((r) => r.instagram?.toLowerCase()).filter(Boolean));

  let added = 0;
  for (const b of PREFILL_BUILDERS) {
    if (slugs.has(b.slug) || (b.website && sites.has(host(b.website))) || (b.instagram && handles.has(b.instagram.toLowerCase()))) continue;
    await db.query(
      `INSERT INTO builders (slug, name, kind, prefilled, city, state, tagline, services, base_vehicles, since, website, instagram, contact_email, phone)
       VALUES ($1, $2, $3, true, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       ON CONFLICT (slug) DO NOTHING`,
      [b.slug, b.name, b.kind, b.city, b.state, b.tagline, b.services ?? [], b.vehicles ?? [], b.since ?? null,
        siteUrl(b.website), b.instagram ?? null, b.email?.toLowerCase() ?? null, b.phone ?? null],
    );
    slugs.add(b.slug);
    added++;
  }
  log(added ? `Prefilled ${added} unclaimed builder pages` : "Prefilled builder pages up to date");
  return added;
}
