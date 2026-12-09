"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CircleAlert, RotateCcw } from "lucide-react";

/** Shown when a page or a form's server action fails unexpectedly, instead of a blank crash page. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 py-12 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-600"><CircleAlert className="h-7 w-7" /></span>
      <h1 className="text-2xl font-extrabold">Something went wrong</h1>
      <p className="max-w-sm text-stone-600">
        That didn&apos;t go through. If you were saving something, it may not have been saved: go back and try again. If it keeps happening, message us.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className="btn"><RotateCcw className="h-4 w-4" /> Try again</button>
        <Link href="/" className="btn-outline">Go home</Link>
      </div>
      {error.digest && <p className="text-xs text-stone-400">Error reference: {error.digest}</p>}
    </div>
  );
}
