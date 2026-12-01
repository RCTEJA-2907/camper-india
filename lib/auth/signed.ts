import "server-only";
import crypto from "node:crypto";
import { requireSecret } from "./config";

// Tamper-proof JSON for short-lived cookies: base64url(payload).base64url(hmac).
export function sign(data: object, ttlSeconds: number): string {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + ttlSeconds * 1000 })).toString("base64url");
  return `${body}.${mac(body)}`;
}

export function unsign<T>(value: string | undefined): T | null {
  if (!value) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(mac(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString());
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data as T;
  } catch {
    return null;
  }
}

function mac(body: string) {
  return crypto.createHmac("sha256", requireSecret()).update(body).digest("base64url");
}
