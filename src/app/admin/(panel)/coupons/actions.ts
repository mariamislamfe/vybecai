"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { COUPON_KINDS } from "@/db/schema";
import { assertOwner } from "@/lib/auth";
import { CODE_RE, normalizeCode } from "@/lib/coupons";
import { cairoLocalToDate } from "@/lib/settings";

export type CouponState = { error?: string; ok?: string } | null;

const money = (label: string) => z.coerce.number({ message: `${label} must be a number.` }).min(0, `${label} can't be negative.`).max(1_000_000, `${label} is too large.`);

/** Makes a discount code. Everything is checked here; the browser's values are never trusted. */
export async function createCoupon(_: CouponState, fd: FormData): Promise<CouponState> {
  await assertOwner();
  const p = z
    .object({
      code: z.string().transform(normalizeCode).refine((c) => CODE_RE.test(c), "Codes are 3–24 letters, numbers, - or _, like VYBE10."),
      kind: z.enum(COUPON_KINDS, { message: "Choose what the code gives." }),
      value: z.coerce.number().min(0).max(1_000_000).default(0),
      minSubtotal: money("The minimum order"),
      maxUses: z
        .string()
        .trim()
        .transform((s) => (s ? Number(s) : null))
        .refine((n) => n === null || (Number.isInteger(n) && n >= 1 && n <= 1_000_000), "Uses must be a whole number from 1, or empty for no limit."),
      startsAt: z.string().trim(),
      endsAt: z.string().trim(),
    })
    .safeParse({
      code: String(fd.get("code") ?? ""),
      kind: fd.get("kind"),
      value: fd.get("value") || 0,
      minSubtotal: fd.get("minSubtotal") || 0,
      maxUses: String(fd.get("maxUses") ?? ""),
      startsAt: String(fd.get("startsAt") ?? ""),
      endsAt: String(fd.get("endsAt") ?? ""),
    });
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;

  let value = 0;
  if (d.kind === "PERCENT") {
    if (!Number.isInteger(d.value) || d.value < 1 || d.value > 90) return { error: "A percentage code takes 1 to 90 (%)." };
    value = d.value;
  } else if (d.kind === "FIXED") {
    if (d.value <= 0) return { error: "Enter how many EGP the code takes off." };
    value = Math.round(d.value * 100);
  }

  const startsAt = d.startsAt ? cairoLocalToDate(d.startsAt) : null;
  const endsAt = d.endsAt ? cairoLocalToDate(d.endsAt) : null;
  if ((d.startsAt && !startsAt) || (d.endsAt && !endsAt)) return { error: "One of the dates isn't valid." };
  if (startsAt && endsAt && endsAt <= startsAt) return { error: "The end date must be after the start date." };
  if (endsAt && endsAt <= new Date()) return { error: "The end date is already in the past." };

  const taken = await db.query.coupons.findFirst({ where: eq(schema.coupons.code, d.code) });
  if (taken) return { error: `${d.code} already exists. Pick another code.` };

  await db.insert(schema.coupons).values({
    code: d.code,
    kind: d.kind,
    value,
    minSubtotal: Math.round(d.minSubtotal * 100),
    maxUses: d.maxUses,
    startsAt,
    endsAt,
  });
  revalidatePath("/admin/coupons");
  return { ok: `${d.code} is ready. Customers enter it at checkout.` };
}

/** Pause or resume a code. */
export async function toggleCoupon(id: string) {
  await assertOwner();
  await db.update(schema.coupons).set({ active: sql`not ${schema.coupons.active}` }).where(eq(schema.coupons.id, z.string().parse(id)));
  revalidatePath("/admin/coupons");
}

/** Delete a code. Orders that used it keep its name and their discount. */
export async function deleteCoupon(id: string) {
  await assertOwner();
  await db.delete(schema.coupons).where(eq(schema.coupons.id, z.string().parse(id)));
  revalidatePath("/admin/coupons");
}
