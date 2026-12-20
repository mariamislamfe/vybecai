import "server-only";
import crypto from "node:crypto";
import { and, eq, gte, isNull, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { GOVERNORATES } from "./format";
import { quoteCart, cartLinesSchema } from "./pricing";
import { createOrderNotifications } from "./notify";

const phoneRe = /^(?:\+?20|0)?1[0125]\d{8}$/;

export const checkoutSchema = z.object({
  idempotencyKey: z.string().uuid(),
  lines: cartLinesSchema.min(1, "Your bag is empty."),
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  phone: z
    .string()
    .transform((s) => s.replace(/[\s-]/g, ""))
    .refine((s) => phoneRe.test(s), "Enter a valid Egyptian mobile number."),
  email: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((s) => (s ? s : undefined))
    .refine((s) => !s || z.email().safeParse(s).success, "Enter a valid email or leave it empty."),
  governorate: z.enum(GOVERNORATES, { message: "Choose your governorate." }),
  city: z.string().trim().min(2, "Enter your city or area.").max(60),
  address: z.string().trim().min(6, "Enter your street address.").max(300),
  notes: z.string().trim().max(500).optional(),
  code: z.string().trim().max(30).optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export class CheckoutError extends Error {
  constructor(message: string, public code: "stock" | "empty" | "invalid" | "coupon" = "invalid") {
    super(message);
  }
}

type PlacedOrder = typeof schema.orders.$inferSelect;

/**
 * Prices, totals, commission, shipping and any discount code are recomputed from the database.
 * Stock is decremented with a conditional UPDATE, so two buyers can't both get the last piece.
 * The idempotency key makes a double click or a retried request return the same order.
 */
export async function placeOrder(input: CheckoutInput, customerId: string | null): Promise<{ order: PlacedOrder; created: boolean }> {
  const existing = await db.query.orders.findFirst({ where: eq(schema.orders.idempotencyKey, input.idempotencyKey) });
  if (existing) return { order: existing, created: false };

  const quote = await quoteCart(input.lines, input.code || undefined);
  if (quote.couponError) throw new CheckoutError(quote.couponError, "coupon");
  if (quote.missing.length || quote.lines.some((l) => l.issue)) {
    throw new CheckoutError("Some items in your bag changed. Review your bag and try again.", "stock");
  }
  if (!quote.lines.length || quote.subtotal <= 0) throw new CheckoutError("Your bag is empty.", "empty");

  try {
    const order = await db.transaction(async (tx) => {
      for (const l of quote.lines) {
        const updated = await tx
          .update(schema.variants)
          .set({ stock: sql`${schema.variants.stock} - ${l.quantity}` })
          .where(and(eq(schema.variants.id, l.variantId), gte(schema.variants.stock, l.quantity)))
          .returning({ id: schema.variants.id });
        if (!updated.length) throw new CheckoutError(`${l.productName} (${l.variantName}) just sold out.`, "stock");
      }

      // one more use of the code, unless it has just run out
      if (quote.coupon) {
        const used = await tx
          .update(schema.coupons)
          .set({ usedCount: sql`${schema.coupons.usedCount} + 1` })
          .where(
            and(
              eq(schema.coupons.id, quote.coupon.id),
              eq(schema.coupons.active, true),
              or(isNull(schema.coupons.maxUses), lt(schema.coupons.usedCount, schema.coupons.maxUses)),
            ),
          )
          .returning({ id: schema.coupons.id });
        if (!used.length) throw new CheckoutError("This code has just been fully used.", "coupon");
      }

      const [{ value }] = await tx
        .insert(schema.counters)
        .values({ name: "order", value: 1001 })
        .onConflictDoUpdate({ target: schema.counters.name, set: { value: sql`${schema.counters.value} + 1` } })
        .returning({ value: schema.counters.value });

      const items = quote.lines.map((l) => ({
        productId: l.productId,
        variantId: l.variantId,
        brandId: l.brandId,
        brandName: l.brandName,
        categoryId: l.categoryId,
        categoryName: l.categoryName,
        productName: l.productName,
        variantName: l.variantName,
        image: l.image,
        unitPrice: l.unitPrice,
        quantity: l.quantity,
        lineTotal: l.lineTotal,
        commission: Math.round((l.lineTotal * l.commissionBps) / 10000),
      }));

      const [order] = await tx
        .insert(schema.orders)
        .values({
          number: `VY-${value}`,
          idempotencyKey: input.idempotencyKey,
          accessToken: crypto.randomBytes(18).toString("base64url"),
          customerId,
          name: input.name,
          phone: input.phone,
          email: input.email ?? null,
          governorate: input.governorate,
          city: input.city,
          address: input.address,
          notes: input.notes || null,
          subtotal: quote.subtotal,
          shipping: quote.shipping,
          discount: quote.discount,
          couponCode: quote.coupon?.code ?? null,
          total: quote.total,
          commission: items.reduce((s, i) => s + i.commission, 0),
        })
        .returning();
      await tx.insert(schema.orderItems).values(items.map((i) => ({ ...i, orderId: order.id })));
      await createOrderNotifications(tx, order, items);
      return order;
    });
    return { order, created: true };
  } catch (e) {
    // a concurrent duplicate submit lost the race on the unique idempotency key: return the winner
    const dup = await db.query.orders.findFirst({ where: eq(schema.orders.idempotencyKey, input.idempotencyKey) });
    if (dup) return { order: dup, created: false };
    throw e;
  }
}
