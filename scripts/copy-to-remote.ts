/*
 * Copies the catalogue from the local embedded database to a Postgres server (e.g. Neon):
 * categories, brands, sections, products, photos, variants, dashboard accounts and settings.
 * Orders, customers and notifications are NOT copied (local ones are test data).
 * Also moves photos that still sit in ./uploads into the database (both sides).
 *
 *   TARGET_DATABASE_URL=postgres://… npx tsx scripts/copy-to-remote.ts
 *
 * Run `npm run db:migrate` against the target first. Safe to re-run: existing rows are kept.
 * Stop the local dev server first: the embedded database can't be opened twice.
 */
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";

const TABLES = ["categories", "brands", "brand_categories", "collections", "products", "product_images", "variants", "users", "settings", "media"];

(async () => {
  const target = process.env.TARGET_DATABASE_URL;
  if (!target?.startsWith("postgres")) throw new Error("Set TARGET_DATABASE_URL.");
  const local = new PGlite(process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite"));
  const remote = new Pool({ connectionString: target, max: 2 });

  // 1. photos still on disk → local media table (only the ones something points to)
  const uploads = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
  const refs = await local.query<{ url: string }>(`
    select logo as url from brands where logo is not null union select cover from brands where cover is not null
    union select image from categories where image is not null union select url from product_images`);
  let moved = 0, missing = 0;
  for (const { url } of refs.rows) {
    if (!url.startsWith("/uploads/")) continue;
    const rel = url.slice("/uploads/".length);
    const have = await local.query(`select 1 from media where path = $1`, [rel]);
    if (have.rows.length) continue;
    const file = path.join(uploads, rel);
    if (!fs.existsSync(file)) { missing++; continue; }
    const data = fs.readFileSync(file);
    await local.query(`insert into media (path, data, mime, bytes) values ($1, $2, 'image/webp', $3)`, [rel, data, data.byteLength]);
    moved++;
  }
  console.log(`photos moved into the local database: ${moved}${missing ? ` (missing on disk: ${missing})` : ""}`);

  // 2. table by table, parents first
  for (const t of TABLES) {
    const cols = await local.query<{ column_name: string; data_type: string }>(
      `select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position`,
      [t],
    );
    const names = cols.rows.map((c) => c.column_name);
    const jsonCols = new Set(cols.rows.filter((c) => c.data_type === "jsonb" || c.data_type === "json").map((c) => c.column_name));
    const rows = (await local.query<Record<string, unknown>>(`select * from "${t}"`)).rows;
    let inserted = 0;
    const BATCH = t === "media" ? 20 : 200;
    for (let i = 0; i < rows.length; i += BATCH) {
      const chunk = rows.slice(i, i + BATCH);
      const params: unknown[] = [];
      const values = chunk.map((r) => {
        const ph = names.map((n) => {
          let v = r[n];
          if (v instanceof Uint8Array && !Buffer.isBuffer(v)) v = Buffer.from(v);
          if (jsonCols.has(n) && v !== null && v !== undefined) v = JSON.stringify(v);
          params.push(v);
          return `$${params.length}`;
        });
        return `(${ph.join(",")})`;
      });
      const res = await remote.query(
        `insert into "${t}" (${names.map((n) => `"${n}"`).join(",")}) values ${values.join(",")} on conflict do nothing`,
        params,
      );
      inserted += res.rowCount ?? 0;
    }
    console.log(`${t}: ${rows.length} local, ${inserted} new on the server`);
  }

  await local.close();
  await remote.end();
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
