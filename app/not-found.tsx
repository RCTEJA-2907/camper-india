import Link from "next/link";
import { Signpost } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <span className="bg-sunset grid h-16 w-16 place-items-center rounded-2xl text-white shadow-lg"><Signpost className="h-8 w-8" /></span>
      <h1 className="text-4xl font-extrabold">Wrong turn</h1>
      <p className="text-stone-500">We couldn&apos;t find that page. It may have moved, or you may not have access to it.</p>
      <Link href="/" className="btn mt-2">Back to exploring</Link>
    </div>
  );
}
