import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { storageKind, storageOk } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Health check for the host (Railway / Render) and uptime monitors: 200 when the app can
// reach Postgres and upload storage, 503 otherwise.
export async function GET() {
  const checks: Record<string, string> = {};
  let ok = true;
  try {
    await db.execute(sql`select 1`);
    checks.database = "ok";
  } catch (e) {
    ok = false;
    checks.database = (e as Error).message.slice(0, 200);
  }
  const storage = await storageOk();
  checks.storage = storage ? `ok (${storageKind})` : `can't reach the ${storageKind} bucket`;
  ok &&= storage;
  return Response.json({ ok, checks }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
