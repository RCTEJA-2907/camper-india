"use client";
import { useRef, useState } from "react";
import { IndianRupee, SendHorizontal, X } from "lucide-react";
import { sendMessage } from "@/app/actions";
import { SubmitButton } from "@/app/components/forms";

export function Composer({ conversationId, listedPrice, isRenter }: { conversationId: number; listedPrice: number; isRenter: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [offerMode, setOfferMode] = useState(false);
  return (
    <form
      ref={ref}
      action={async (fd) => {
        await sendMessage(fd);
        ref.current?.reset();
        setOfferMode(false);
      }}
      className="space-y-3 border-t border-stone-100 bg-white p-3 sm:p-4"
    >
      <input type="hidden" name="conversationId" value={conversationId} />
      {offerMode && (
        <label className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm ring-1 ring-brand-100">
          <span className="font-bold">{isRenter ? "Your offer" : "Counter-offer"}</span>
          <span className="flex items-center rounded-xl bg-white pl-3 ring-1 ring-brand-200 focus-within:ring-2 focus-within:ring-brand-500">
            ₹
            <input name="offer" type="number" min={500} step={100} defaultValue={Math.round((listedPrice * 0.9) / 100) * 100} className="w-24 bg-transparent px-2 py-2 font-bold outline-none" required />
          </span>
          <span className="text-stone-500">per day · listed ₹{listedPrice.toLocaleString("en-IN")}</span>
        </label>
      )}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOfferMode((v) => !v)}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold whitespace-nowrap transition ${
            offerMode ? "bg-stone-100 text-stone-700 hover:bg-stone-200" : "bg-brand-50 text-brand-700 ring-1 ring-brand-200 hover:bg-brand-100"
          }`}
        >
          {offerMode ? <><X className="h-4 w-4" /> Cancel offer</> : <><IndianRupee className="h-4 w-4" /> Make offer</>}
        </button>
        <input name="body" placeholder={offerMode ? "Add a note (optional)" : "Write a message…"} className="input rounded-full" autoComplete="off" />
        <SubmitButton aria-label="Send" pendingText="" className="bg-sunset grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-white shadow-md transition hover:brightness-110 active:scale-95 disabled:opacity-70">
          <SendHorizontal className="h-5 w-5" />
        </SubmitButton>
      </div>
    </form>
  );
}
