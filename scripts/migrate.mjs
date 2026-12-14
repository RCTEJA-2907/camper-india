// Applies the SQL migrations in drizzle/ (same journal as `drizzle-kit migrate`), then exits.
// Plain JS so the production image can run it without dev tools; the container runs it on every start.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import net from "node:net";
import pg from "pg";
import { prefillBuilders } from "./prefill-builders.mjs";

// Node tries each of the database's IPv6 and IPv4 addresses for only 250 ms by default. When the app and
// the database are on different continents (Railway Singapore → Neon Ohio is ~250 ms) every try times out
// and the connection fails with ETIMEDOUT. Give each address a fair chance.
net.setDefaultAutoSelectFamilyAttemptTimeout(3000);

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

// Where we're connecting, without the password, so a failed start says which database it couldn't reach.
let where = "(unparseable DATABASE_URL)";
try {
  const u = new URL(url);
  where = `${u.hostname}:${u.port || 5432}/${u.pathname.slice(1)} (sslmode=${u.searchParams.get("sslmode") ?? "not set"})`;
} catch { /* keep the placeholder */ }

const NETWORK = new Set(["ETIMEDOUT", "ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "ECONNRESET", "EHOSTUNREACH", "ENETUNREACH"]);
const codeOf = (e) => e?.code ?? e?.cause?.code;

async function run() {
  const pool = new pg.Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 15_000 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
    // Unclaimed builder pages for businesses we've listed (adds new ones only). Never blocks a start.
    await prefillBuilders(pool).catch((e) => console.error("Prefilling builder pages failed:", e));
  } finally {
    await pool.end().catch(() => {});
  }
}

console.log(`Migrating ${where}`);
// A few tries: serverless databases (Neon) can take a few seconds to wake up.
for (let attempt = 1; ; attempt++) {
  try {
    await run();
    console.log("Migrations up to date");
    break;
  } catch (e) {
    const code = codeOf(e);
    if (NETWORK.has(code) && attempt < 4) {
      console.warn(`Can't reach the database yet (${code}), retrying in ${attempt * 5}s…`);
      await new Promise((r) => setTimeout(r, attempt * 5000));
      continue;
    }
    if (NETWORK.has(code)) {
      console.error(`\nCan't reach the database at ${where}: ${code}.`);
      console.error("Check DATABASE_URL (host, and ?sslmode=require for Neon) and that the database is running and accepts outside connections.\n");
    } else {
      console.error("Migration failed:", e);
    }
    process.exitCode = 1;
    break;
  }
}
