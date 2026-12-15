import "server-only";
import { headers } from "next/headers";

/*
 * Fixed-window limiter kept in memory. Enough for a single server; behind several
 * instances, swap the Map for Redis/Upstash with the same interface.
 */
const buckets = new Map<string, { count: number; reset: number }>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local").slice(0, 64);
}

export async function rateLimit(bucket: string, limit: number, windowSec: number, keyExtra = "") {
  const key = `${bucket}:${await clientIp()}:${keyExtra}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowSec * 1000 });
  } else if (++b.count > limit) {
    return { ok: false, retryAfter: Math.ceil((b.reset - now) / 1000) };
  }
  if (buckets.size > 20000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  return { ok: true, retryAfter: 0 };
}
