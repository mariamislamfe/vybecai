import "server-only";
import { and, asc, desc, eq, gte, lte, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { orders, orderItems, brands, variants, products } = schema;

export const RANGES = { "7": 7, "30": 30, "90": 90, "365": 365 } as const;
export type RangeKey = keyof typeof RANGES;

/* Cancelled orders never count toward revenue. */
const live = ne(orders.status, "CANCELLED");

export async function ownerOverview(days: number) {
  const since = new Date(Date.now() - days * 86400000);
  since.setHours(0, 0, 0, 0);
  const inRange = and(live, gte(orders.createdAt, since));

  const [totals] = await db
    .select({
      orders: sql<number>`count(*)::int`,
      gmv: sql<number>`coalesce(sum(${orders.subtotal}),0)::int`,
      shipping: sql<number>`coalesce(sum(${orders.shipping}),0)::int`,
      // VYBECAI pays for discount codes out of its commission
      commission: sql<number>`coalesce(sum(${orders.commission} - ${orders.discount}),0)::int`,
    })
    .from(orders)
    .where(inRange);

  const [{ units }] = await db
    .select({ units: sql<number>`coalesce(sum(${orderItems.quantity}),0)::int` })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(inRange);

  const daily = await db
    .select({
      // days are Cairo days, like the chart's
      day: sql<string>`to_char(${orders.createdAt} at time zone 'Africa/Cairo', 'YYYY-MM-DD')`,
      gmv: sql<number>`sum(${orders.subtotal})::int`,
      n: sql<number>`count(*)::int`,
    })
    .from(orders)
    .where(inRange)
    .groupBy(sql`1`)
    .orderBy(sql`1`);

  // every active brand appears, so a brand with no sales shows up as the lowest
  const byBrandSales = await db
    .select({
      brandId: orderItems.brandId,
      name: orderItems.brandName,
      revenue: sql<number>`sum(${orderItems.lineTotal})::int`,
      commission: sql<number>`sum(${orderItems.commission})::int`,
      units: sql<number>`sum(${orderItems.quantity})::int`,
      orders: sql<number>`count(distinct ${orderItems.orderId})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(inRange)
    .groupBy(orderItems.brandId, orderItems.brandName);
  const allBrands = await db.query.brands.findMany({ where: eq(brands.active, true), columns: { id: true, name: true, accent: true, slug: true } });
  const seen = new Map(byBrandSales.map((b) => [b.brandId, b]));
  const brandRows = [
    ...byBrandSales.map((b) => ({ ...b, accent: allBrands.find((x) => x.id === b.brandId)?.accent ?? "#999" })),
    ...allBrands.filter((b) => !seen.has(b.id)).map((b) => ({ brandId: b.id, name: b.name, revenue: 0, commission: 0, units: 0, orders: 0, accent: b.accent })),
  ].sort((a, b) => b.revenue - a.revenue);

  const byCategory = await db
    .select({
      name: orderItems.categoryName,
      revenue: sql<number>`sum(${orderItems.lineTotal})::int`,
      units: sql<number>`sum(${orderItems.quantity})::int`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(inRange)
    .groupBy(orderItems.categoryName)
    .orderBy(desc(sql`2`));

  const [{ pending }] = await db.select({ pending: sql<number>`count(*)::int` }).from(orders).where(eq(orders.status, "PENDING"));

  const recent = await db.query.orders.findMany({ orderBy: desc(orders.createdAt), limit: 8, with: { items: { columns: { brandName: true } } } });

  const lowStock = await db
    .select({ id: variants.id, stock: variants.stock, variant: sql<string>`case when ${variants.option2} is null then ${variants.name} else ${variants.name} || ' / ' || ${variants.option2} end`, product: products.name, productId: products.id, brand: brands.name })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .innerJoin(brands, eq(brands.id, products.brandId))
    .where(and(lte(variants.stock, 3), eq(products.active, true)))
    .orderBy(asc(variants.stock))
    .limit(10);

  return { totals: { ...totals, units }, daily, since, brandRows, byCategory, pending, recent, lowStock };
}

/* A brand admin sees only their own lines. */
export async function brandOrders(brandId: string) {
  const rows = await db
    .select({
      orderId: orders.id,
      number: orders.number,
      status: orders.status,
      createdAt: orders.createdAt,
      name: orders.name,
      city: orders.city,
      governorate: orders.governorate,
      product: orderItems.productName,
      variant: orderItems.variantName,
      quantity: orderItems.quantity,
      lineTotal: orderItems.lineTotal,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(eq(orderItems.brandId, brandId))
    .orderBy(desc(orders.createdAt))
    .limit(300);
  const byOrder = new Map<string, { number: string; status: string; createdAt: Date; name: string; city: string; governorate: string; lines: { product: string; variant: string; quantity: number; lineTotal: number }[] }>();
  for (const r of rows) {
    const o = byOrder.get(r.orderId) ?? { number: r.number, status: r.status, createdAt: r.createdAt, name: r.name, city: r.city, governorate: r.governorate, lines: [] };
    o.lines.push({ product: r.product, variant: r.variant, quantity: r.quantity, lineTotal: r.lineTotal });
    byOrder.set(r.orderId, o);
  }
  return [...byOrder.values()].slice(0, 100);
}

