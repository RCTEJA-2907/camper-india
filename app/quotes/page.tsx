import Link from "next/link";
import { Hammer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { builderOf, listQuotes } from "@/lib/builder-queries";
import { QuoteList } from "./QuoteList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your build quotes · Camper India" };

export default async function MyQuotes() {
  const user = await requireUser(undefined, "/quotes");
  const [rows, mine] = await Promise.all([listQuotes({ requesterId: user.id }), builderOf(user.id)]);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Getting a van built</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Your quotes</h1>
          <p className="mt-1 text-stone-600">Requests you sent to builders, and their prices.</p>
        </div>
        <Link href="/builders" className="btn"><Hammer className="h-4 w-4" /> Find builders</Link>
      </div>
      {mine && (
        <p className="rounded-2xl bg-violet-50 px-4 py-3 text-sm text-violet-900 ring-1 ring-violet-100">
          Looking for requests sent to {mine.name}? They&apos;re on your <Link href="/workshop" className="font-bold underline">builder dashboard</Link>.
        </p>
      )}
      <QuoteList rows={rows} side="requester" empty={<>No quote requests yet. <Link href="/builders" className="font-bold text-brand-600 hover:underline">Browse builders</Link> and ask a few for a price.</>} />
    </div>
  );
}
