"use client";

import { createContext, useContext, useEffect, useState, useTransition, type FormHTMLAttributes, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CircleAlert, Loader2 } from "lucide-react";
import type { ActionResult } from "@/lib/flash-shared";
import { clearErrorToasts, toast } from "./Toaster";

const Pending = createContext(false);
const FormErrorCtx = createContext<string | undefined>(undefined);

/** Next.js marks redirect() and notFound() with a digest; those must keep travelling up. */
function isNavigation(e: unknown) {
  const d = (e as { digest?: unknown })?.digest;
  return typeof d === "string" && (d.startsWith("NEXT_REDIRECT") || d.startsWith("NEXT_HTTP_ERROR_FALLBACK") || d === "NEXT_NOT_FOUND");
}

export const SAVE_FAILED = "Couldn't save that. Check your connection and try again; nothing you typed was lost.";

/**
 * A form for a server action that returns { error } instead of redirecting when the input is wrong.
 * Unlike <form action>, it doesn't clear what was typed (or the files picked) when the action fails,
 * shows the error next to the button and as a toast, and turns a crash or a dropped upload into an
 * error toast instead of an error page. On success the action redirects with flash().
 */
export function ActionForm({
  action, children, ...rest
}: { action: (fd: FormData) => Promise<ActionResult>; children: ReactNode } & Omit<FormHTMLAttributes<HTMLFormElement>, "action" | "onSubmit">) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <Pending value={pending}>
      <FormErrorCtx value={error}>
        <form
          {...rest}
          onSubmit={(e) => {
            e.preventDefault();
            if (pending) return;
            const fd = new FormData(e.currentTarget);
            setError(undefined);
            clearErrorToasts();
            start(async () => {
              try {
                const r = await action(fd);
                if (r?.error) {
                  setError(r.error);
                  toast({ kind: "error", text: r.error });
                } else if (r?.ok) toast(r.ok);
              } catch (err) {
                if (isNavigation(err)) throw err;
                console.error(err);
                setError(SAVE_FAILED);
                toast({ kind: "error", text: "Something went wrong", detail: SAVE_FAILED });
              }
            });
          }}
        >
          {children}
        </form>
      </FormErrorCtx>
    </Pending>
  );
}

/** The error from the last submit of the surrounding <ActionForm>, or one passed in. */
export function FormError({ error }: { error?: string }) {
  const fromForm = useContext(FormErrorCtx);
  const msg = fromForm ?? error;
  if (!msg) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-100">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {msg}
    </p>
  );
}

/**
 * A submit button that shows a spinner and its pendingText while the form is being sent, so a slow
 * upload never looks like nothing happened. Works in a plain <form action> and in <ActionForm>.
 */
export function SubmitButton({
  children, pendingText = "Saving…", className = "btn", disabled, confirm, ...rest
}: { children: ReactNode; pendingText?: ReactNode; /** Ask before sending, e.g. for a delete. */ confirm?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending: formPending } = useFormStatus();
  const busy = useContext(Pending) || formPending;
  return (
    <button
      {...rest}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
        rest.onClick?.(e);
      }}
      type={rest.type ?? "submit"} disabled={busy || disabled} aria-busy={busy} className={`${className} disabled:cursor-wait`}>
      {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> {pendingText}</> : children}
    </button>
  );
}

/** Toast the result of a useActionState form each time a new one comes back. */
export function useActionToast(state?: { error?: string; ok?: string } | null) {
  useEffect(() => {
    if (state?.error) toast({ kind: "error", text: state.error });
    else if (state?.ok) toast(state.ok);
  }, [state]);
}
