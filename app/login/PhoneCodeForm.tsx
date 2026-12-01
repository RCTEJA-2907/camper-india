"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { requestCode, verifyLoginCode, verifySignupPhone, type CodeState } from "./actions";
import { WhatsAppIcon } from "./BrandIcons";

const RESEND_S = 30;

/** Two steps: mobile number → 6-digit code sent on WhatsApp. Used on /login and /signup. */
export function PhoneCodeForm({ purpose, submitLabel }: { purpose: "login" | "signup"; submitLabel?: string }) {
  const [sendState, send, sending] = useActionState(requestCode, { step: "phone" } as CodeState);
  const [verifyState, verify, verifying] = useActionState(purpose === "login" ? verifyLoginCode : verifySignupPhone, {
    step: "code",
  } as CodeState);
  const [editing, setEditing] = useState(false);
  const [left, setLeft] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  const onCodeStep = sendState.step === "code" && !editing;
  const phone = sendState.phone ?? "";

  useEffect(() => {
    if (!sendState.sentAt) return;
    setEditing(false);
    setLeft(RESEND_S);
    codeRef.current?.focus();
    const t = setInterval(() => setLeft((s) => (s <= 1 ? (clearInterval(t), 0) : s - 1)), 1000);
    return () => clearInterval(t);
  }, [sendState.sentAt]);

  if (!onCodeStep) {
    return (
      <form action={send} className="space-y-3">
        <label className="block">
          <span className="label">Mobile number</span>
          <span className="flex items-stretch overflow-hidden rounded-xl border border-stone-200 bg-white transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100 hover:border-stone-300">
            <span className="grid place-items-center border-r border-stone-200 bg-stone-50 px-3 text-sm font-semibold text-stone-600">+91</span>
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="98765 43210"
              defaultValue={phone.startsWith("+91") ? phone.slice(3) : phone}
              required
              className="w-full bg-transparent px-3 py-3 text-base tracking-wide outline-none"
            />
          </span>
        </label>
        {sendState.error && <p className="text-sm font-medium text-rose-600">{sendState.error}</p>}
        <button disabled={sending} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-bold text-white shadow-[0_6px_16px_-6px_rgba(37,211,102,0.7)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60">
          {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <WhatsAppIcon />}
          {sending ? "Sending code…" : "Send code on WhatsApp"}
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600">
        We sent a 6-digit code on WhatsApp to <span className="font-bold text-stone-900">{phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2")}</span>.
      </p>
      {sendState.devCode && (
        <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200">
          <span className="font-bold">Dev mode:</span> WhatsApp isn&apos;t connected, so here&apos;s the code: <span className="font-mono font-bold tracking-widest">{sendState.devCode}</span>
        </p>
      )}
      <form action={verify} className="space-y-3">
        <input type="hidden" name="phone" value={phone} />
        <label className="block">
          <span className="label">Code</span>
          <input
            ref={codeRef}
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            placeholder="••••••"
            required
            className="input py-3 text-center font-mono text-2xl tracking-[0.5em]"
          />
        </label>
        {(verifyState.error || sendState.error) && <p className="text-sm font-medium text-rose-600">{verifyState.error ?? sendState.error}</p>}
        <button disabled={verifying} className="btn w-full py-3">
          {verifying ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
          {submitLabel ?? "Verify and continue"}
        </button>
      </form>
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={() => setEditing(true)} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-stone-600 hover:text-stone-900">
          <ArrowLeft className="h-4 w-4" /> Change number
        </button>
        <form action={send}>
          <input type="hidden" name="phone" value={phone} />
          <button disabled={left > 0 || sending} className="cursor-pointer font-semibold text-brand-600 hover:text-brand-700 disabled:cursor-default disabled:text-stone-400">
            {left > 0 ? `Resend in ${left}s` : "Resend code"}
          </button>
        </form>
      </div>
    </div>
  );
}
