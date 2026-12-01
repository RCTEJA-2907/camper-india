"use client";
import { useRef, useState } from "react";
import { sendMessage } from "@/app/actions";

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
      className="space-y-2 border-t border-stone-200 bg-white p-3"
    >
      <input type="hidden" name="conversationId" value={conversationId} />
      {offerMode && (
        <label className="flex items-center gap-2 text-sm">
          <span>{isRenter ? "Offer" : "Counter-offer"} ₹</span>
          <input name="offer" type="number" min={500} step={100} defaultValue={Math.round((listedPrice * 0.9) / 100) * 100} className="input w-32" required />
          <span className="text-stone-500">per day (listed ₹{listedPrice.toLocaleString("en-IN")})</span>
        </label>
      )}
      <div className="flex gap-2">
        <input name="body" placeholder={offerMode ? "Add a note (optional)" : "Write a message…"} className="input" autoComplete="off" />
        <button type="button" onClick={() => setOfferMode((v) => !v)} className="btn-outline whitespace-nowrap">
          {offerMode ? "Cancel offer" : "₹ Make offer"}
        </button>
        <button className="btn">Send</button>
      </div>
    </form>
  );
}
