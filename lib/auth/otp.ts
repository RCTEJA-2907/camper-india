import "server-only";
import crypto from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { requireSecret, whatsappMode } from "./config";
import { sendWhatsAppCode } from "./whatsapp";

const { otpCodes } = schema;
const CODE_TTL_MIN = 10;
const RESEND_AFTER_S = 30;
const MAX_SENDS_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;

const hashCode = (phone: string, code: string) =>
  crypto.createHmac("sha256", requireSecret()).update(`${phone}:${code}`).digest("hex");
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

export type SendResult = { ok: true; devCode?: string } | { ok: false; error: string };

export async function sendOtp(phone: string): Promise<SendResult> {
  const [{ recent, lastAt }] = await db
    .select({ recent: sql<number>`count(*)::int`, lastAt: sql<string | null>`max(${otpCodes.createdAt})` })
    .from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), gt(otpCodes.createdAt, ago(3_600_000))));
  if (recent >= MAX_SENDS_PER_HOUR) return { ok: false, error: "Too many codes requested. Try again in an hour." };
  if (lastAt && Date.now() - new Date(lastAt).getTime() < RESEND_AFTER_S * 1000)
    return { ok: false, error: `Please wait ${RESEND_AFTER_S} seconds before asking for another code.` };

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  const sent = await sendWhatsAppCode(phone, code);
  if (!sent.ok) return sent;
  await db.insert(otpCodes).values({
    phone,
    codeHash: hashCode(phone, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MIN * 60_000).toISOString(),
  });
  // In mock mode, hand the code back so the dev UI can show it.
  return whatsappMode() === "mock" ? { ok: true, devCode: code } : { ok: true };
}

/** True if `code` is the latest live code for `phone`. Each code works once; 5 wrong tries burn it. */
export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false;
  const row = await db.query.otpCodes.findFirst({
    where: and(eq(otpCodes.phone, phone), isNull(otpCodes.consumedAt), gt(otpCodes.expiresAt, new Date().toISOString())),
    orderBy: desc(otpCodes.createdAt),
  });
  if (!row || row.attempts >= MAX_ATTEMPTS) return false;

  const a = Buffer.from(row.codeHash);
  const b = Buffer.from(hashCode(phone, code));
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);
  const [updated] = await db
    .update(otpCodes)
    .set(match ? { consumedAt: new Date().toISOString() } : { attempts: sql`${otpCodes.attempts} + 1` })
    .where(and(eq(otpCodes.id, row.id), isNull(otpCodes.consumedAt)))
    .returning({ id: otpCodes.id });
  return match && !!updated;
}
