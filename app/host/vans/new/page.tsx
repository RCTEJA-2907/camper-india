import { requireUser } from "@/lib/auth";
import { VanForm } from "./VanForm";
import { claudeEnabled } from "@/lib/ai/claude";

export default async function NewVan() {
  await requireUser("host", "/host/vans/new");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="eyebrow">Become a host</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-5xl">List your campervan</h1>
        <p className="mt-2 text-stone-500">Share a tour video and AI fills in the details and writes your description. You check it, then publish.</p>
      </div>
      <VanForm aiMode={claudeEnabled() ? "claude" : "demo"} />
    </div>
  );
}
