import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export { UPLOAD_DIR } from "../storage";

declare global {
  // eslint-disable-next-line no-var
  var __camperPool: Pool | undefined;
}

// One pool per process (reused across hot reloads in dev).
const pool = (globalThis.__camperPool ??= new Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://camper:camper@localhost:5432/camper",
  max: 10,
}));

export const db = drizzle(pool, { schema });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
