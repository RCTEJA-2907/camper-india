"use client";

import { useState } from "react";
import { BadgeCheck, Ban, Eye, EyeOff, RotateCcw } from "lucide-react";
import { ActionForm, SubmitButton } from "@/app/components/forms";
import { setHidden, setSuspended, setVerified } from "./actions";

const REASONS = [
  "Fake or scam listing",
  "Illegal content or activity",
  "Misleading details or photos",
  "Spam or advertising",
  "Abusive or offensive",
  "Duplicate",
  "Owner asked us to remove it",
  "Other",
];

const small = "py-1.5 px-3 text-xs";

function ReasonFields({ what }: { what: string }) {
  return (
    <>
      <label className="block">
        <span className="label">Reason</span>
        <select name="reason" required defaultValue="" className="input py-2">
          <option value="" disabled>Pick a reason…</option>
          {REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="label">Note (shown to the owner)</span>
        <textarea name="note" rows={2} maxLength={900} className="input py-2" placeholder={`What's wrong with this ${what}?`} />
      </label>
    </>
  );
}

/** Hide (with a reason) or restore a van, story, workshop page or review. */
export function HideControl({ type, id, hidden, what = type }: { type: "van" | "story" | "builder" | "review"; id: number; hidden: boolean; what?: string }) {
  const [open, setOpen] = useState(false);
  if (hidden)
    return (
      <ActionForm action={setHidden}>
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="hide" value="0" />
        <SubmitButton className={`btn-outline ${small}`} pendingText="Restoring…" confirm={`Make this ${what} visible to everyone again?`}>
          <RotateCcw className="h-3.5 w-3.5" /> Restore
        </SubmitButton>
      </ActionForm>
    );
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={`btn-outline ${small} hover:border-rose-600 hover:text-rose-700`}>
        <EyeOff className="h-3.5 w-3.5" /> Hide
      </button>
    );
  return (
    <ActionForm action={async (fd) => { const r = await setHidden(fd); if (!r?.error) setOpen(false); return r; }} className="w-72 space-y-2 rounded-xl bg-rose-50/60 p-3 ring-1 ring-rose-200">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="hide" value="1" />
      <ReasonFields what={what} />
      <div className="flex gap-2">
        <SubmitButton className={`btn-dark bg-rose-600 hover:bg-rose-700 ${small}`} pendingText="Hiding…"><EyeOff className="h-3.5 w-3.5" /> Hide {what}</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className={`btn-outline ${small}`}>Cancel</button>
      </div>
    </ActionForm>
  );
}

/** Suspend an account (signs them out, blocks sign-in) or lift a suspension. */
export function SuspendControl({ userId, suspended, name }: { userId: number; suspended: boolean; name: string }) {
  const [open, setOpen] = useState(false);
  if (suspended)
    return (
      <ActionForm action={setSuspended} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={userId} />
        <input type="hidden" name="suspend" value="0" />
        <label className="flex items-center gap-1.5 text-xs text-stone-600">
          <input type="checkbox" name="restore_content" defaultChecked className="accent-brand-600" /> Also restore posts the suspension hid
        </label>
        <SubmitButton className={`btn-outline ${small}`} pendingText="Lifting…" confirm={`Let ${name} sign in again?`}>
          <RotateCcw className="h-3.5 w-3.5" /> Lift suspension
        </SubmitButton>
      </ActionForm>
    );
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={`btn-outline ${small} hover:border-rose-600 hover:text-rose-700`}>
        <Ban className="h-3.5 w-3.5" /> Suspend
      </button>
    );
  return (
    <ActionForm action={async (fd) => { const r = await setSuspended(fd); if (!r?.error) setOpen(false); return r; }} className="w-80 space-y-2 rounded-xl bg-rose-50/60 p-3 ring-1 ring-rose-200">
      <input type="hidden" name="id" value={userId} />
      <input type="hidden" name="suspend" value="1" />
      <p className="text-xs text-stone-600">{name} will be signed out everywhere and can&apos;t sign in until you lift it.</p>
      <ReasonFields what="account" />
      <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
        <input type="checkbox" name="hide_content" defaultChecked className="accent-rose-600" /> Also hide their vans, stories, workshop and reviews
      </label>
      <div className="flex gap-2">
        <SubmitButton className={`btn-dark bg-rose-600 hover:bg-rose-700 ${small}`} pendingText="Suspending…" confirm={`Suspend ${name}?`}><Ban className="h-3.5 w-3.5" /> Suspend</SubmitButton>
        <button type="button" onClick={() => setOpen(false)} className={`btn-outline ${small}`}>Cancel</button>
      </div>
    </ActionForm>
  );
}

/** Give or remove a workshop's Verified tick. */
export function VerifyControl({ builderId, verified }: { builderId: number; verified: boolean }) {
  return (
    <ActionForm action={setVerified}>
      <input type="hidden" name="id" value={builderId} />
      <input type="hidden" name="verified" value={verified ? "0" : "1"} />
      <SubmitButton className={`btn-outline ${small}`} pendingText="Saving…">
        {verified ? <><Eye className="h-3.5 w-3.5" /> Unverify</> : <><BadgeCheck className="h-3.5 w-3.5" /> Verify</>}
      </SubmitButton>
    </ActionForm>
  );
}
