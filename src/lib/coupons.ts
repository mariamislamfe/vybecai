import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { CouponKind } from "@/db/schema";
import { egp } from "./format";

/** How customers may type a code; it is matched in capitals, spaces ignored. */
export const normalizeCode = (s: string) => s.replace(/\s+/g, "").toUpperCase();
export const CODE_RE = /^[A-Z0-9_-]{3,24}$/;

export function couponLabel(kind: CouponKind, value: number): string {
  if (kind === "PERCENT") return `${value}% off`;
  if (kind === "FIXED") return `${egp(value)} off`;
  return "Free delivery";
}

export type CouponResult =
  | { ok: true; id: string; code: string; label: string; discount: number; freeShipping: boolean }
  | { ok: false; error: string };

/**
 * Checks a code against the bag, from the database. `subtotal` is the products' total in piasters.
 * The discount never goes above the subtotal; free delivery is applied by the caller.
 */
export async function evaluateCoupon(raw: string, subtotal: number, now = new Date()): Promise<CouponResult> {
  const code = normalizeCode(raw);
  if (!CODE_RE.test(code)) return { ok: false, error: "This code isn't valid." };
  const c = await db.query.coupons.findFirst({ where: eq(schema.coupons.code, code) });
  if (!c || !c.active) return { ok: false, error: "This code isn't valid." };
  if (c.startsAt && now < c.startsAt) return { ok: false, error: "This code isn't active yet." };
  if (c.endsAt && now > c.endsAt) return { ok: false, error: "This code has expired." };
  if (c.maxUses != null && c.usedCount >= c.maxUses) return { ok: false, error: "This code has been fully used." };
  if (subtotal < c.minSubtotal) return { ok: false, error: `Add ${egp(c.minSubtotal - subtotal)} more to use this code.` };

  const discount =
    c.kind === "PERCENT" ? Math.round((subtotal * c.value) / 100) : c.kind === "FIXED" ? Math.min(c.value, subtotal) : 0;
  return { ok: true, id: c.id, code: c.code, label: couponLabel(c.kind, c.value), discount, freeShipping: c.kind === "FREE_SHIPPING" };
}
