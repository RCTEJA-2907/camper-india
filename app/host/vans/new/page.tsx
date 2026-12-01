import { requireUser } from "@/lib/auth";
import { VanForm } from "./VanForm";

export default async function NewVan() {
  await requireUser("host");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="eyebrow">Become a host</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">List your campervan</h1>
        <p className="mt-2 text-stone-500">Paste a YouTube or Instagram tour to fill in the details for you, then check and publish.</p>
      </div>
      <VanForm />
    </div>
  );
}
