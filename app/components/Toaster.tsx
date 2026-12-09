"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { FLASH_COOKIE, type ToastInput } from "@/lib/flash-shared";

const EVENT = "ci:toast";

/** Show a toast from client code. Server actions use flash() from lib/flash.ts instead. */
export function toast(t: ToastInput | string) {
  window.dispatchEvent(new CustomEvent<ToastInput>(EVENT, { detail: typeof t === "string" ? { text: t } : t }));
}

/** Take down error toasts, e.g. when the form is sent again. */
export function clearErrorToasts() {
  window.dispatchEvent(new Event(`${EVENT}:clear-errors`));
}

type Item = ToastInput & { id: number; leaving?: boolean };
let nextId = 1;

function takeFlash(): ToastInput | null {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${FLASH_COOKIE}=`))?.slice(FLASH_COOKIE.length + 1);
  if (!raw) return null;
  document.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`;
  try {
    const b64 = decodeURIComponent(raw).replace(/-/g, "+").replace(/_/g, "/");
    const json = new TextDecoder().decode(Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)));
    const t = JSON.parse(json) as ToastInput;
    return typeof t?.text === "string" ? t : null;
  } catch {
    return null;
  }
}

/** One place for every success and error message in the app. Mounted once, in the root layout. */
export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  const close = useCallback((id: number) => {
    setItems((p) => p.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setItems((p) => p.filter((x) => x.id !== id)), 200);
  }, []);

  useEffect(() => {
    const add = (t: ToastInput) => {
      const id = nextId++;
      setItems((p) => [...p.filter((x) => x.text !== t.text), { kind: "success" as const, ...t, id }].slice(-3));
      setTimeout(() => close(id), t.kind === "error" || t.href || t.detail ? 9000 : 5000);
    };
    // A server action sets the cookie in its response; the page it lands on may be the same one,
    // so keep looking rather than only on navigation. Reading document.cookie is cheap.
    const check = () => {
      const t = takeFlash();
      if (t) add(t);
    };
    check();
    const timer = setInterval(check, 250);
    const onToast = (e: Event) => add((e as CustomEvent<ToastInput>).detail);
    const onClear = () => setItems((p) => p.filter((x) => x.kind !== "error"));
    window.addEventListener(EVENT, onToast);
    window.addEventListener(`${EVENT}:clear-errors`, onClear);
    return () => {
      clearInterval(timer);
      window.removeEventListener(EVENT, onToast);
      window.removeEventListener(`${EVENT}:clear-errors`, onClear);
    };
  }, [close]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-50 flex flex-col items-center gap-2 px-4 sm:top-20">
      {items.map((t) => {
        const Icon = t.kind === "error" ? CircleAlert : t.kind === "info" ? Info : CheckCircle2;
        const tone = t.kind === "error" ? "text-rose-600" : t.kind === "info" ? "text-sky-600" : "text-forest-600";
        return (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl bg-white p-4 shadow-[0_20px_50px_-12px_rgba(28,25,23,0.35)] ring-1 transition duration-200 ${
              t.kind === "error" ? "ring-rose-200" : "ring-stone-200"
            } ${t.leaving ? "-translate-y-2 opacity-0" : "animate-toast-in"}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold text-stone-900">{t.text}</p>
              {t.detail && <p className="mt-0.5 break-words text-stone-600">{t.detail}</p>}
              {t.href && (
                <Link href={t.href} onClick={() => close(t.id)} className="mt-2 inline-block font-bold text-brand-600 hover:underline">
                  {t.cta ?? "Open"} →
                </Link>
              )}
            </div>
            <button type="button" onClick={() => close(t.id)} aria-label="Dismiss" className="-m-1 grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-stone-700">
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
