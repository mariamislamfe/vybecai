import "server-only";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";

/*
 * Fixed-window limiter kept in the database, so the count is shared by every server
 * instance (Vercel runs many). One upsert per check.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local").slice(0, 64);
}

const t = schema.rateLimits;
let lastSweep = 0;

export async function rateLimit(bucket: string, limit: number, windowSec: number, keyExtra = "") {
  const key = `${bucket}:${await clientIp()}:${keyExtra}`.slice(0, 300);
  const now = new Date();
  const reset = new Date(now.getTime() + windowSec * 1000);
  const [row] = await db
    .insert(t)
    .values({ key, count: 1, resetAt: reset })
    .onConflictDoUpdate({
      target: t.key,
      set: {
        count: sql`case when ${t.resetAt} < ${now} then 1 else ${t.count} + 1 end`,
        resetAt: sql`case when ${t.resetAt} < ${now} then ${reset} else ${t.resetAt} end`,
      },
    })
    .returning({ count: t.count, resetAt: t.resetAt });
  // now and then, clear windows that ended an hour ago
  if (now.getTime() - lastSweep > 600_000) {
    lastSweep = now.getTime();
    db.delete(t).where(sql`${t.resetAt} < ${new Date(now.getTime() - 3600_000)}`).catch(() => {});
  }
  if (row.count > limit) return { ok: false, retryAfter: Math.max(1, Math.ceil((new Date(row.resetAt).getTime() - now.getTime()) / 1000)) };
  return { ok: true, retryAfter: 0 };
}
