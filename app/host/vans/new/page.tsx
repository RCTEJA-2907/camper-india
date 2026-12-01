import { requireUser } from "@/lib/auth";
import { VanForm } from "./VanForm";

export default async function NewVan() {
  await requireUser("host");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">List your campervan</h1>
        <p className="text-stone-500">Paste a YouTube or Instagram tour to fill in the details for you, then check and publish.</p>
      </div>
      <VanForm />
    </div>
  );
}
