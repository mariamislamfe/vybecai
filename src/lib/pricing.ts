import "server-only";
import { asc, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { evaluateCoupon } from "./coupons";
import { getSetting } from "./settings";

/* The browser only ever sends variant ids and quantities. Everything with a price on it comes from here. */
export const cartLinesSchema = z
  .array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
  .max(50);
export type CartLineInput = z.infer<typeof cartLinesSchema>[number];

export type QuotedLine = {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  optionName: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  brandAccent: string;
  commissionBps: number;
  categoryId: string;
  categoryName: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  issue: null | "unavailable" | "out_of_stock" | "reduced";
};

export type Quote = {
  lines: QuotedLine[];
  missing: string[];
  subtotal: number;
  /* money off from a discount code */
  discount: number;
  /* the code that applied, or why the one typed didn't */
  coupon: { id: string; code: string; label: string } | null;
  couponError: string | null;
  shipping: number;
  total: number;
  freeShippingOver: number;
  itemCount: number;
};

export async function quoteCart(input: CartLineInput[], code?: string): Promise<Quote> {
  // merge duplicate variant lines
  const merged = new Map<string, number>();
  for (const l of input) merged.set(l.variantId, Math.min(20, (merged.get(l.variantId) ?? 0) + l.quantity));
  const ids = [...merged.keys()];
  const store = await getSetting("store");

  const rows = ids.length
    ? await db.query.variants.findMany({
        where: inArray(schema.variants.id, ids),
        with: {
          product: {
            with: {
              brand: true,
              category: true,
              images: { orderBy: asc(schema.productImages.sortOrder), columns: { url: true, optionValue: true } },
            },
          },
        },
      })
    : [];
  const found = new Map(rows.map((r) => [r.id, r]));

  const lines: QuotedLine[] = [];
  const missing: string[] = [];
  for (const [variantId, wanted] of merged) {
    const v = found.get(variantId);
    if (!v) {
      missing.push(variantId);
      continue;
    }
    const p = v.product;
    const available = p.active && p.brand.active && p.category.active;
    const quantity = available ? Math.min(wanted, Math.max(0, v.stock)) : 0;
    const unitPrice = v.price ?? p.price;
    lines.push({
      variantId,
      productId: p.id,
      productSlug: p.slug,
      productName: p.name,
      variantName: v.option2 ? `${v.name} / ${v.option2}` : v.name,
      optionName: p.option2Name ? `${p.optionName} / ${p.option2Name}` : p.optionName,
      brandId: p.brandId,
      brandName: p.brand.name,
      brandSlug: p.brand.slug,
      brandAccent: p.brand.accent,
      commissionBps: p.brand.commissionBps,
      categoryId: p.categoryId,
      categoryName: p.category.name,
      // the photo of the chosen colour when there is one
      image: (p.images.find((im) => im.optionValue === v.name) ?? p.images.find((im) => !im.optionValue) ?? p.images[0])?.url ?? null,
      unitPrice,
      quantity: available ? wanted : 0,
      lineTotal: unitPrice * quantity,
      stock: v.stock,
      issue: !available ? "unavailable" : v.stock <= 0 ? "out_of_stock" : wanted > v.stock ? "reduced" : null,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  let shipping = subtotal === 0 ? 0 : store.freeShippingOver > 0 && subtotal >= store.freeShippingOver ? 0 : store.shippingFee;

  let discount = 0;
  let coupon: Quote["coupon"] = null;
  let couponError: string | null = null;
  if (code && subtotal > 0) {
    const c = await evaluateCoupon(code, subtotal);
    if (c.ok) {
      discount = c.discount;
      if (c.freeShipping) shipping = 0;
      coupon = { id: c.id, code: c.code, label: c.label };
    } else couponError = c.error;
  }
  return {
    lines,
    missing,
    subtotal,
    discount,
    coupon,
    couponError,
    shipping,
    total: subtotal - discount + shipping,
    freeShippingOver: store.freeShippingOver,
    itemCount: lines.reduce((s, l) => s + Math.min(l.quantity, Math.max(0, l.stock)), 0),
  };
}
