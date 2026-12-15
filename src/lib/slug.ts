import "server-only";
import { and, eq, ne } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 70) || "item";

/* Adds -2, -3… until the slug is free (ignoring the row being edited). */
export async function uniqueSlug(table: PgTable & { slug: PgColumn; id: PgColumn }, base: string, selfId?: string) {
  const root = slugify(base);
  for (let i = 1; i < 200; i++) {
    const s = i === 1 ? root : `${root}-${i}`;
    const hit = await db
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.slug, s), selfId ? ne(table.id, selfId) : undefined))
      .limit(1);
    if (!hit.length) return s;
  }
  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}
