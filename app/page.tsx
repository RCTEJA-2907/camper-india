import { listVans } from "@/lib/queries";
import { VAN_TYPES } from "@/lib/facilities";
import { VanCard } from "./components/VanCard";

export const dynamic = "force-dynamic";

export default async function Browse({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const vans = listVans({
    city: sp.city,
    sleeps: Number(sp.sleeps) || undefined,
    type: sp.type || undefined,
    maxPrice: Number(sp.maxPrice) || undefined,
  });

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-forest-800 to-forest-700 px-6 py-10 text-white">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Your home on wheels, anywhere in India</h1>
        <p className="mt-2 max-w-xl text-white/80">
          Rent campervans and motorhomes straight from their owners. Clear daily prices with free kilometres, and you can
          chat with the host to agree a deal.
        </p>
        <form className="mt-6 grid gap-3 rounded-xl bg-white p-3 text-stone-900 sm:grid-cols-5">
          <input name="city" defaultValue={sp.city} placeholder="City or state (e.g. Manali, Goa)" className="input sm:col-span-2" />
          <select name="sleeps" defaultValue={sp.sleeps ?? ""} className="input">
            <option value="">Any group size</option>
            {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Sleeps {n}+</option>)}
          </select>
          <select name="type" defaultValue={sp.type ?? ""} className="input">
            <option value="">Any type</option>
            {VAN_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
          <button className="btn">Search</button>
        </form>
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">{vans.length} van{vans.length === 1 ? "" : "s"} available</h2>
          {(sp.city || sp.sleeps || sp.type) && <a href="/" className="text-sm text-brand-600">Clear filters</a>}
        </div>
        {vans.length === 0 ? (
          <p className="card text-stone-500">No vans match yet. Try a nearby city or fewer filters.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {vans.map((v) => <VanCard key={v.id} van={v} />)}
          </div>
        )}
      </section>
    </div>
  );
}
