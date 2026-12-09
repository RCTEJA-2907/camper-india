import { asc } from "drizzle-orm";
import { requireHost } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { builderOf } from "@/lib/builder-queries";
import { VanForm } from "./VanForm";
import { claudeEnabled } from "@/lib/ai/claude";

export default async function NewVan() {
  const user = await requireHost("/host/vans/new");
  const mine = await builderOf(user.id);
  const builders = mine
    ? []
    : await db.select({ id: schema.builders.id, name: schema.builders.name, city: schema.builders.city }).from(schema.builders).orderBy(asc(schema.builders.name));
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="eyebrow">{mine ? mine.name : "Become a host"}</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">{mine ? "Add a van you built" : "List your campervan"}</h1>
        <p className="mt-2 text-stone-500">
          {mine
            ? "Share a walkaround video and AI fills in the specs and writes the description. Show it off, and choose whether it's also up for rent."
            : "Share a tour video and AI fills in the details and writes your description. You check it, then publish."}
        </p>
      </div>
      <VanForm aiMode={claudeEnabled() ? "claude" : "demo"} workshop={mine ? { id: mine.id, name: mine.name, city: mine.city } : null} builders={builders} />
    </div>
  );
}
