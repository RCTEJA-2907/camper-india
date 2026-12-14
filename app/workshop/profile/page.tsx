import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { builderEmbedsOf, builderMediaOf, builderOf } from "@/lib/builder-queries";
import { BuilderForm } from "@/app/builders/BuilderForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit your workshop · Camper India" };

export default async function EditWorkshop() {
  const user = await requireUser(undefined, "/workshop/profile");
  const b = await builderOf(user.id);
  if (!b) redirect("/builders/join");
  const [media, embeds] = await Promise.all([builderMediaOf(b.id), builderEmbedsOf(b.id)]);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/workshop" className="inline-flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-900">
        <ArrowLeft className="h-4 w-4" /> Builder dashboard
      </Link>
      <div>
        <p className="eyebrow">Your workshop page</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Edit {b.name}</h1>
        <p className="mt-1 text-stone-600">Your short link stays <b>camperindia.com/b/{b.slug}</b> even if you rename the business.</p>
      </div>
      <BuilderForm b={b} media={media} embeds={embeds} />
    </div>
  );
}
