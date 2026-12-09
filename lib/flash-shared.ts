/** A one-off message shown as a toast on the next page, carried through redirects in a short-lived cookie. */
export const FLASH_COOKIE = "ci_flash";

export type ToastKind = "success" | "error" | "info";

export interface ToastInput {
  text: string;
  kind?: ToastKind;
  /** A second, smaller line. */
  detail?: string;
  /** An optional button in the toast. */
  href?: string;
  cta?: string;
}

/** What a server action called from <ActionForm> returns when it doesn't redirect. */
export type ActionResult = { error?: string; ok?: string } | void;
