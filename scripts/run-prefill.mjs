// `npm run prefill`: add any new unclaimed builder pages from prefill-builders-data.mjs.
import "dotenv/config";
import pg from "pg";
import { prefillBuilders } from "./prefill-builders.mjs";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
try {
  await prefillBuilders(pool);
} finally {
  await pool.end();
}
