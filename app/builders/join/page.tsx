import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Hammer, IndianRupee, MessageSquareQuote, Users } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { builderOf } from "@/lib/builder-queries";
import { WorkshopArt } from "@/app/components/BuilderCta";
import { BuilderForm } from "../BuilderForm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "List your campervan workshop · Camper India",
  description: "Campervan builders: list your workshop free on Camper India and get quote requests from people across India.",
};

const PERKS = [
  { icon: Users, t: "Customers who are ready", d: "People already renting and travelling in campervans, now planning their own." },
  { icon: MessageSquareQuote, t: "Detailed quote requests", d: "Base vehicle, budget, beds, timeline: you know the job before you reply." },
  { icon: IndianRupee, t: "Free to list", d: "No fee to list your workshop or to receive quote requests." },
  { icon: BadgeCheck, t: "A page that sells for you", d: "Your builds, videos and prices at camperindia.com/builders/your-name." },
];

export default async function JoinBuilders({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await currentUser();
  const mine = user ? await builderOf(user.id) : null;
  if (mine) redirect("/workshop");
  const { error } = await searchParams;

  return (
    <div className="space-y-10">
      <section className="bg-night relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden text-white sm:-mt-10">
        <WorkshopArt />
        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 ring-1 ring-white/20 backdrop-blur">
            <Hammer className="h-3.5 w-3.5 text-brand-300" /> For campervan builders
          </p>
          <h1 className="max-w-3xl text-4xl leading-[1.04] font-extrabold sm:text-6xl">
            Your builds deserve <span className="text-sunset">more customers</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-white/75 sm:text-lg">
            Camper India is where Indians rent campervans, plan road trips and now get their own van built. List your workshop in five minutes and start getting quote requests.
          </p>
          {!user && (
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/api/auth/next?to=/builders/join" className="btn px-6 py-3.5 text-base">List my workshop, free <ArrowRight className="h-5 w-5" /></Link>
              <span className="text-sm text-white/60">Sign in with Google or WhatsApp, then add your details.</span>
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PERKS.map((p) => (
          <div key={p.t} className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-100 text-brand-700"><p.icon className="h-5 w-5" /></span>
            <p className="mt-4 font-display text-lg font-bold">{p.t}</p>
            <p className="mt-1 text-sm text-stone-600">{p.d}</p>
          </div>
        ))}
      </section>

      {user ? (
        <section className="mx-auto max-w-3xl space-y-4">
          <div>
            <p className="eyebrow">Step 2 of 2</p>
            <h2 className="mt-1 text-3xl font-extrabold">Set up your workshop page</h2>
            <p className="mt-1 text-stone-600">Only the name, city and what you build are needed now. You can add photos and prices any time.</p>
          </div>
          <BuilderForm phone={user.phone ?? user.unverifiedPhone} city={user.city} error={error} />
        </section>
      ) : (
        <section className="card mx-auto flex max-w-3xl flex-col items-center gap-4 py-10 text-center">
          <p className="font-display text-2xl font-bold">Ready when you are</p>
          <p className="max-w-md text-stone-600">Create your account (pick &ldquo;Build vans&rdquo;), and you&apos;ll come straight back here to set up your page.</p>
          <Link href="/api/auth/next?to=/builders/join" className="btn px-6 py-3">Get started <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/builders" className="text-sm font-semibold text-brand-600 hover:underline">See other builders on Camper India</Link>
        </section>
      )}
    </div>
  );
}
