import "server-only";
import { cookies } from "next/headers";
import { FLASH_COOKIE, type ToastInput } from "./flash-shared";

export type { ToastInput } from "./flash-shared";

/**
 * Show a toast on the next page the browser renders: call it in a server action (or route handler)
 * right before redirect() or revalidatePath(). <Toaster/> in the root layout picks it up and clears it.
 */
export async function flash(text: string, more: Omit<ToastInput, "text"> = {}) {
  const value: ToastInput = { kind: "success", ...more, text };
  (await cookies()).set(FLASH_COOKIE, Buffer.from(JSON.stringify(value)).toString("base64url"), {
    path: "/",
    maxAge: 60,
    sameSite: "lax",
    httpOnly: false, // the client reads and deletes it
  });
}
