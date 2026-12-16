import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/*
 * Production: DATABASE_URL=postgres://… (Neon, Supabase, RDS…).
 * Local development: no DATABASE_URL → an embedded Postgres (PGlite) stored in ./.data/pglite.
 * Same schema, same SQL, same migrations either way.
 */
function create() {
  const url = process.env.DATABASE_URL;
  if (url && url.startsWith("postgres")) {
    // serverless hosts run many small instances: keep each one's pool small (use Neon's -pooler URL)
    const pool = new Pool({ connectionString: url, max: process.env.VERCEL ? 3 : 10, idleTimeoutMillis: 10_000 });
    return drizzlePg(pool, { schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add it in Vercel → Settings → Environment Variables, then redeploy.");
  }
  const dir = process.env.PGLITE_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "pglite");
  fs.mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  return drizzlePglite(client, { schema }) as unknown as ReturnType<typeof drizzlePg<typeof schema>>;
}

type DB = ReturnType<typeof create>;
const g = globalThis as unknown as { __vybeDb?: DB };

/*
 * Opened on first use, not on import: `next build` imports every route in several
 * workers at once, and an embedded database must never be opened twice in parallel.
 */
function real(): DB {
  return (g.__vybeDb ??= create());
}
export const db: DB = new Proxy({} as DB, {
  get(_t, prop) {
    const target = real();
    const v = Reflect.get(target, prop, target);
    return typeof v === "function" ? v.bind(target) : v;
  },
});
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
