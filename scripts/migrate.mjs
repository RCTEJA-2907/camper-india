// Applies the SQL migrations in drizzle/ (same journal as `drizzle-kit migrate`), then exits.
// Plain JS so the production image can run it without dev tools; the container runs it on every start.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
  console.log("Migrations up to date");
} catch (e) {
  console.error("Migration failed:", e);
  process.exitCode = 1;
} finally {
  await pool.end();
}
